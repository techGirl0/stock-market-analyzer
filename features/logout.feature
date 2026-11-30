Feature: Log out
  As an authenticated user
  I want to log out of my account
  In order to end my session and revoke my refresh token.

  Background:
    Given I am on the homepage

  Scenario: Successfully log out and revoke refresh token (Happy Path)
    Given I am signed in with username "USER" and password "PASSWORD"
    When I log out of my account
    Then the logout should succeed
    And my refresh token should no longer be accepted

  Scenario: Log out fails when not authenticated (Unhappy Path)
    Given I am not signed in
    When I attempt to log out without valid authentication
    Then the request should be rejected as unauthenticated

  Scenario: Log out fails with a malformed refresh token (Unhappy Path)
    Given I am signed in with username "USER" and password "PASSWORD"
    When I attempt to log out with an invalid refresh token "short"
    Then the request should fail with a validation error
