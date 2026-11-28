# Spec Delta

## ADDED Requirements

### Requirement: System blocks deletion of terms with dependent records
The system SHALL refuse to delete an academic term that still has enrollments, grades, sub-periods or school-day calendar entries.

#### Scenario: Reject deletion with dependent records
- **WHEN** an authorized user deletes an academic term that has enrollments, grades, periods or school days
- **THEN** the system SHALL reject the request with a validation error

#### Scenario: Delete an empty term
- **WHEN** a user deletes an academic term without any dependent records
- **THEN** the system SHALL remove the term

### Requirement: System exposes the academic structure of a term
The system SHALL expose the academic structure of a term, including its sub-periods and school-day calendar summary.

#### Scenario: Request the structure of a term
- **WHEN** a user requests the academic structure of an academic term
- **THEN** the system SHALL return its sub-periods and the school-day calendar summary
