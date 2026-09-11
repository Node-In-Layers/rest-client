@rest-client
Feature: REST client feature transport

  The REST client resolves feature routes, sends authenticated HTTP requests via axios,
  and can bootstrap an SDK with createClient.

  Scenario: executeRestFeature uses the default domain and feature path
    Given a mock REST server is running
    And rest-client services are loaded against the mock server
    When I execute getHealth with executeRestFeature
    Then the REST response status is "ok"
    And the mock server received a POST at "/health/get-health"

  Scenario: createRestFeature can use an explicit route override
    Given a mock REST server is running
    And rest-client services are loaded against the mock server
    When I call login via createRestFeature with path "/auth/login"
    Then the REST response status is "logged-in"
    And the mock server received a POST at "/auth/login"

  Scenario: credentials are sent on the HTTP request via axios
    Given a mock REST server is running
    And rest-client services are loaded against the mock server with credential key "test-api-key"
    When I execute getHealth with executeRestFeature
    Then the mock server received header "Authorization" with value "Bearer test-api-key"

  Scenario: createClient loads domains and invokes a REST feature
    Given a mock REST server is running
    When I create a REST client against the mock server
    And I call getHealth on the client
    Then the REST response status is "ok"
