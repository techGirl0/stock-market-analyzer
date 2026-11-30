Feature: Delete Account
  As an authenticated user
  I want to permanently delete my account
  In order to remove my personal data, watchlists, portfolios, and alerts.

  Background:
    Given I am on the homepage

  Scenario: Successfully delete own account and revoke access (Happy Path)
    Given I am signed in with username "USER" and password "PASSWORD"
    When I delete my account
    Then the account deletion should succeed
    And my previous access token should be rejected
    And I should no longer be able to log in with the deleted credentials

  Scenario: Deleting account removes watchlists, portfolios, and alerts (Happy Path)
    Given I am signed in with username "USER" and password "PASSWORD"
    And I have a watchlist, a portfolio, and a price alert
    When I delete my account
    Then the account deletion should succeed
    And all of my watchlists, portfolios, and alerts should be removed from the database

  Scenario: Delete account fails when not authenticated (Unhappy Path)
    Given I am not signed in
    When I attempt to delete my account without authentication
    Then the request should be rejected as unauthenticated
