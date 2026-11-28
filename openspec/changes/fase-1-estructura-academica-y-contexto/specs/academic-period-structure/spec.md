# Spec Delta

## Purpose

Structure each academic year into hierarchical sub-periods (quimesters/trimesters and partials) and a school-day calendar, so attendance, grades and reports can be scheduled against a defined teaching schedule.

## ADDED Requirements

### Requirement: System manages hierarchical academic periods
The system SHALL organize quimesters/trimesters and partials as hierarchical sub-periods of an academic year, each with its own name, sequence and date range.

#### Scenario: Create a quimester within an academic year
- **WHEN** an authorized user creates a quimester or trimester for an academic year
- **THEN** the system SHALL persist it as a sub-period of that year with its name, sequence and dates

#### Scenario: Create a partial within a quimester
- **WHEN** a user creates a partial inside a quimester or trimester
- **THEN** the system SHALL store it as a child of that sub-period with its own dates

#### Scenario: List the period tree of an academic year
- **WHEN** a user requests the periods of an academic year
- **THEN** the system SHALL return them grouped by parent with their sequence

### Requirement: System validates sub-period dates
The system SHALL reject sub-periods whose date ranges fall outside their academic year or overlap a sibling sub-period.

#### Scenario: Reject dates outside the academic year
- **WHEN** a user submits sub-period dates outside the start and end dates of the academic year
- **THEN** the system SHALL reject the request with validation errors

#### Scenario: Reject overlapping sibling periods
- **WHEN** a user submits a sub-period whose dates overlap another sub-period under the same parent
- **THEN** the system SHALL reject the request with validation errors

### Requirement: System tracks school days
The system SHALL maintain a school-day calendar per academic year distinguishing school days, holidays and special days, with one entry per date.

#### Scenario: Generate school days for a date range
- **WHEN** an authorized user generates the calendar for a date range selecting weekdays
- **THEN** the system SHALL create the corresponding school-day entries for that academic year

#### Scenario: Mark a date as holiday
- **WHEN** a user marks an existing or future date as a holiday or special day
- **THEN** the system SHALL record the date with its type and description

#### Scenario: Reject duplicate calendar dates
- **WHEN** a user registers a date that already exists in the calendar of that academic year
- **THEN** the system SHALL reject the request with validation errors

### Requirement: System reports calendar counts
The system SHALL report the number of school days, holidays and special days for an academic year and for each of its sub-periods.

#### Scenario: Count school days of an academic year
- **WHEN** a user requests the calendar summary of an academic year
- **THEN** the system SHALL return the totals of school days, holidays and special days

#### Scenario: Count school days within a sub-period
- **WHEN** a user requests the calendar summary for a quimester or partial
- **THEN** the system SHALL return the school days falling inside that sub-period's date range
