Feature: Log in
  As a registered user
  I want to log in with my email address and password
  In order to access my authenticated account features.

  Background:
    Given I am on the homepage

  Scenario: Successfully log in with valid credentials (Happy Path)
    Given an account already exists with email "trader@example.com" and password "ValidPassword123!"
    And I am on the "login" page
    When I log in with email "trader@example.com" and password "ValidPassword123!"
    Then I should be authenticated with access and refresh tokens

  Scenario: Log in fails with wrong password (Unhappy Path)
    Given an account already exists with email "trader@example.com" and password "ValidPassword123!"
    And I am on the "login" page
    When I log in with email "trader@example.com" and password "WrongPassword123!"
    Then login should fail with an invalid credentials error

  Scenario: Log in fails for a non-existent account without revealing account state (Unhappy Path)
    Given I am on the "login" page
    When I log in with email "missing@example.com" and password "ValidPassword123!"
    Then login should fail with an invalid credentials error
