"""Shared create/conflict/ownership handling for the FastCRUD-backed services."""

from typing import Any
from uuid import UUID

from fastcrud import FastCRUD
from pydantic import BaseModel
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import BackendError


async def owned_or_404(
    crud: FastCRUD[Any, Any, Any, Any, Any, Any],
    session: AsyncSession,
    read_schema: type[BaseModel],
    *,
    user_id: UUID,
    record_id: UUID,
    not_found_message: str,
) -> Any:
    """Fetch one user-owned record or raise the standard resource_not_found 404."""
    record = await crud.get(db=session, schema_to_select=read_schema, id=record_id, user_id=user_id)
    if record is None:
        raise BackendError("resource_not_found", not_found_message, 404)
    return record


async def create_record(
    crud: FastCRUD[Any, Any, Any, Any, Any, Any],
    session: AsyncSession,
    payload: BaseModel,
    read_schema: type[BaseModel],
) -> Any:
    """Insert one record and commit; internal_error when nothing is returned."""
    record = await crud.create(db=session, object=payload, schema_to_select=read_schema)
    await session.commit()
    if record is None:
        raise BackendError("internal_error", "The record could not be created.", 500)
    return record


async def create_unique(
    crud: FastCRUD[Any, Any, Any, Any, Any, Any],
    session: AsyncSession,
    payload: BaseModel,
    read_schema: type[BaseModel],
    conflict_message: str,
) -> Any:
    """Insert one record; unique-constraint violations become a 409 conflict."""
    try:
        return await create_record(crud, session, payload, read_schema)
    except IntegrityError as exc:
        await session.rollback()
        raise BackendError("resource_conflict", conflict_message, 409) from exc
