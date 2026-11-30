Feature: Register Account
  As a guest user
  I want to register an account with an email address and password
  In order to securely access personal watchlists, portfolios, alerts, and AI features.

  Background:
    Given I am on the homepage

  Scenario: Successfully register a new account (Happy Path)
    Given I am on the "register" page
    When I submit registration with email "newuser@example.com" and password "ValidPassword123!"
    Then my account should be created and I should receive authentication tokens
    And my password should be stored hashed rather than in plain text

  Scenario: Registration fails with invalid email or short password (Unhappy Path)
    Given I am on the "register" page
    When I submit registration with email "not-an-email" and password "short"
    Then registration should fail with a validation error

  Scenario: Registration fails when email is already registered (Unhappy Path)
    Given an account already exists with email "existing@example.com" and password "ValidPassword123!"
    And I am on the "register" page
    When I submit registration with email "existing@example.com" and password "ValidPassword123!"
    Then registration should fail with a conflict error
