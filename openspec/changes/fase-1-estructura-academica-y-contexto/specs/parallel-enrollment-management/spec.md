# Spec Delta

## Purpose

Assign students to a specific grade and parallel within an academic year, keep per-parallel rosters, and support bulk assignment so enrollment data is structured instead of free text.

## ADDED Requirements

### Requirement: System manages parallels per course and academic year
The system SHALL maintain parallels for a course (grade) within an academic year, identified by name and with an optional capacity.

#### Scenario: Create a parallel for a course and year
- **WHEN** an authorized user creates a parallel for a course in an academic year
- **THEN** the system SHALL persist it with its name and optional capacity

#### Scenario: Reject duplicate parallel names
- **WHEN** a user creates a parallel whose name already exists for the same course and academic year
- **THEN** the system SHALL reject the request with validation errors

#### Scenario: Keep legacy parallel values usable
- **WHEN** enrollments carry parallel names previously stored as free text
- **THEN** the system SHALL keep those names available for filtering and reporting alongside the structured parallels

### Requirement: System assigns students to a parallel within an academic year
The system SHALL enroll a student in a course and parallel of an academic year, and allow reassigning the student to another parallel of the same year.

#### Scenario: Enroll a student with a parallel
- **WHEN** an authorized user enrolls a student in a course and parallel of an academic year
- **THEN** the system SHALL record the enrollment with the selected parallel

#### Scenario: Reassign a student to another parallel
- **WHEN** a user changes the parallel of an existing enrollment in the same academic year
- **THEN** the system SHALL update the enrollment while keeping its identity

#### Scenario: Enforce parallel capacity
- **WHEN** a user assigns a student to a parallel that is already at capacity
- **THEN** the system SHALL reject the assignment with a validation error

### Requirement: System supports bulk assignment of students to a parallel
The system SHALL allow assigning multiple selected students to a course and parallel of an academic year in a single operation.

#### Scenario: Bulk assign selected students
- **WHEN** an authorized user assigns several students to a course and parallel of an academic year
- **THEN** the system SHALL create or update the enrollments and report the created, updated and failed counts

#### Scenario: Report failures without aborting the operation
- **WHEN** some of the selected students cannot be assigned (duplicate enrollment or capacity reached)
- **THEN** the system SHALL process the remaining students and return the per-student errors

### Requirement: System provides a roster per parallel
The system SHALL list the students enrolled in a parallel of an academic year with their identifying data.

#### Scenario: Request the roster of a parallel
- **WHEN** a user requests the roster of a course and parallel for an academic year
- **THEN** the system SHALL return the enrolled students with name and document number
