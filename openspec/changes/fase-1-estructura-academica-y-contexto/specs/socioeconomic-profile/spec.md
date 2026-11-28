# Spec Delta

## Purpose

Capture each student's socioeconomic situation and family environment through a sectioned form whose sections and fields are defined in the database, and produce a downloadable PDF report of the completed record.

## ADDED Requirements

### Requirement: System provides the socioeconomic form structure
The system SHALL serve the socioeconomic form structure as ordered sections with their fields, including field type, options and validation rules.

#### Scenario: Retrieve the form structure
- **WHEN** an authorized user requests the socioeconomic form structure
- **THEN** the system SHALL return its sections in order with their fields, types, options and rules

#### Scenario: Mark required fields
- **WHEN** a field is defined as required
- **THEN** the system SHALL include that requirement in the served structure

#### Scenario: Serve repeatable sections
- **WHEN** a section is defined as repeatable (for example family members)
- **THEN** the system SHALL indicate its repeatability so multiple entries can be captured

### Requirement: System stores socioeconomic form responses
The system SHALL store one socioeconomic form per student with its answers keyed to the defined fields, keeping drafts until submission.

#### Scenario: Save a draft
- **WHEN** an authorized user saves answers for a student's socioeconomic form
- **THEN** the system SHALL persist them as a draft associated with that student

#### Scenario: Update previously saved answers
- **WHEN** a user saves the form again after editing
- **THEN** the system SHALL update the stored answers without duplicating the form

#### Scenario: Store multiple entries of a repeatable section
- **WHEN** a user fills a repeatable section with several entries (for example parents and siblings)
- **THEN** the system SHALL store each entry separately for the same field

### Requirement: System validates responses against defined fields
The system SHALL validate submitted answers against the field definitions, rejecting missing required values and values that do not match the field type or options.

#### Scenario: Reject missing required fields
- **WHEN** a user submits the form without a required field
- **THEN** the system SHALL reject the request with validation errors naming the field

#### Scenario: Reject invalid values
- **WHEN** a user submits a value that does not match the field type or allowed options
- **THEN** the system SHALL reject the request with validation errors

### Requirement: System tracks socioeconomic form completion
The system SHALL track each student's form status (draft or submitted) with its submission date, and expose that status when viewing the student.

#### Scenario: Submit the form
- **WHEN** an authorized user submits the socioeconomic form
- **THEN** the system SHALL mark it as submitted with the submission date

#### Scenario: Show completion status in the student detail
- **WHEN** a user views a student's detail
- **THEN** the system SHALL show whether the student's socioeconomic form is absent, draft or submitted

### Requirement: System exports the socioeconomic form as PDF
The system SHALL generate a PDF report of a student's socioeconomic form containing the student's identification data and every section with its answers.

#### Scenario: Download the PDF report
- **WHEN** an authorized user requests the PDF of a student's socioeconomic form
- **THEN** the system SHALL return a PDF document with the form sections and answers

#### Scenario: Restrict export by permission
- **WHEN** a user without export permission requests the PDF
- **THEN** the system SHALL deny access to the export
