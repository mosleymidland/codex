/**
 * SQLite schema for Arc Layer operational memory.
 *
 * Migrations are an ordered, append-only list. Each migration has a stable id
 * and idempotent-ish DDL; `runMigrations` records applied ids in
 * `_migrations` and only applies new ones. Array/record fields are stored as
 * JSON text and (de)serialized in the repository layer.
 */

export interface Migration {
  id: string;
  up: string;
}

export const MIGRATIONS: Migration[] = [
  {
    id: "0001_init",
    up: `
    CREATE TABLE IF NOT EXISTS workspaces (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      workspaceId TEXT NOT NULL,
      name TEXT NOT NULL,
      businessName TEXT NOT NULL,
      websiteUrl TEXT,
      projectType TEXT NOT NULL,
      engagementObjective TEXT NOT NULL DEFAULT '',
      businessProblem TEXT NOT NULL DEFAULT '',
      intendedOutcome TEXT NOT NULL DEFAULT '',
      constraints TEXT NOT NULL DEFAULT '',
      repositoryPath TEXT NOT NULL DEFAULT '',
      workflowKey TEXT NOT NULL,
      currentStageKey TEXT NOT NULL,
      currentRoleKey TEXT NOT NULL,
      workflowStatus TEXT NOT NULL DEFAULT 'active',
      fields TEXT NOT NULL DEFAULT '{}',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (workspaceId) REFERENCES workspaces(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS stage_runs (
      id TEXT PRIMARY KEY,
      projectId TEXT NOT NULL,
      stageKey TEXT NOT NULL,
      status TEXT NOT NULL,
      startedAt TEXT,
      completedAt TEXT,
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS evidence (
      id TEXT PRIMARY KEY,
      projectId TEXT NOT NULL,
      title TEXT NOT NULL,
      evidenceType TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT '',
      sourceUrl TEXT,
      localFileRef TEXT,
      capturedAt TEXT NOT NULL,
      reliability TEXT NOT NULL,
      verification TEXT NOT NULL,
      serviceRelevance TEXT NOT NULL DEFAULT '[]',
      geographyRelevance TEXT NOT NULL DEFAULT '[]',
      tags TEXT NOT NULL DEFAULT '[]',
      createdAt TEXT NOT NULL,
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS claims (
      id TEXT PRIMARY KEY,
      projectId TEXT NOT NULL,
      text TEXT NOT NULL,
      status TEXT NOT NULL,
      supportingEvidenceIds TEXT NOT NULL DEFAULT '[]',
      contradictingEvidenceIds TEXT NOT NULL DEFAULT '[]',
      permittedUsage TEXT NOT NULL DEFAULT '',
      risk TEXT NOT NULL DEFAULT 'medium',
      owner TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS decisions (
      id TEXT PRIMARY KEY,
      projectId TEXT NOT NULL,
      question TEXT NOT NULL,
      decision TEXT NOT NULL DEFAULT '',
      rationale TEXT NOT NULL DEFAULT '',
      decidingRoleKey TEXT NOT NULL,
      supportingEvidenceIds TEXT NOT NULL DEFAULT '[]',
      assumptions TEXT NOT NULL DEFAULT '[]',
      downstreamImpact TEXT NOT NULL DEFAULT '',
      approvalState TEXT NOT NULL DEFAULT 'pending',
      revisions TEXT NOT NULL DEFAULT '[]',
      supersededByDecisionId TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS deliverables (
      id TEXT PRIMARY KEY,
      projectId TEXT NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      roleKey TEXT NOT NULL,
      status TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      format TEXT NOT NULL DEFAULT 'markdown',
      sourceInputIds TEXT NOT NULL DEFAULT '[]',
      version INTEGER NOT NULL DEFAULT 1,
      approvalState TEXT NOT NULL DEFAULT 'pending',
      destination TEXT NOT NULL,
      dependencies TEXT NOT NULL DEFAULT '[]',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS pages (
      id TEXT PRIMARY KEY,
      projectId TEXT NOT NULL,
      name TEXT NOT NULL,
      route TEXT NOT NULL,
      pageType TEXT NOT NULL DEFAULT 'standard',
      targetAudience TEXT NOT NULL DEFAULT '',
      primaryUserIntent TEXT NOT NULL DEFAULT '',
      trafficSource TEXT NOT NULL DEFAULT '',
      searchIntent TEXT NOT NULL DEFAULT '',
      primaryCta TEXT NOT NULL DEFAULT '',
      journeyRole TEXT NOT NULL DEFAULT '',
      requiredEvidenceIds TEXT NOT NULL DEFAULT '[]',
      proofRequirements TEXT NOT NULL DEFAULT '[]',
      objectionsAddressed TEXT NOT NULL DEFAULT '[]',
      sectionSequence TEXT NOT NULL DEFAULT '[]',
      copyStatus TEXT NOT NULL DEFAULT 'not_started',
      designStatus TEXT NOT NULL DEFAULT 'not_started',
      buildStatus TEXT NOT NULL DEFAULT 'not_started',
      qaStatus TEXT NOT NULL DEFAULT 'not_run',
      dependencies TEXT NOT NULL DEFAULT '[]',
      state TEXT NOT NULL DEFAULT 'proposed',
      approvalState TEXT NOT NULL DEFAULT 'pending',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS handoffs (
      id TEXT PRIMARY KEY,
      projectId TEXT NOT NULL,
      fromRoleKey TEXT NOT NULL,
      toRoleKey TEXT NOT NULL,
      objective TEXT NOT NULL DEFAULT '',
      requiredInputs TEXT NOT NULL DEFAULT '[]',
      completedInputs TEXT NOT NULL DEFAULT '[]',
      decisionsAlreadyMade TEXT NOT NULL DEFAULT '[]',
      openQuestions TEXT NOT NULL DEFAULT '[]',
      expectedOutputs TEXT NOT NULL DEFAULT '[]',
      completionCriteria TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'draft',
      acknowledgedAt TEXT,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS qa_checks (
      id TEXT PRIMARY KEY,
      projectId TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      result TEXT NOT NULL DEFAULT 'not_run',
      severity TEXT NOT NULL DEFAULT 'major',
      evidence TEXT NOT NULL DEFAULT '',
      owner TEXT NOT NULL DEFAULT '',
      resolution TEXT NOT NULL DEFAULT '',
      pageId TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activity (
      id TEXT PRIMARY KEY,
      projectId TEXT NOT NULL,
      kind TEXT NOT NULL,
      summary TEXT NOT NULL,
      entityType TEXT NOT NULL DEFAULT '',
      entityId TEXT,
      at TEXT NOT NULL,
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_evidence_project ON evidence(projectId);
    CREATE INDEX IF NOT EXISTS idx_claims_project ON claims(projectId);
    CREATE INDEX IF NOT EXISTS idx_decisions_project ON decisions(projectId);
    CREATE INDEX IF NOT EXISTS idx_deliverables_project ON deliverables(projectId);
    CREATE INDEX IF NOT EXISTS idx_pages_project ON pages(projectId);
    CREATE INDEX IF NOT EXISTS idx_handoffs_project ON handoffs(projectId);
    CREATE INDEX IF NOT EXISTS idx_qa_project ON qa_checks(projectId);
    CREATE INDEX IF NOT EXISTS idx_activity_project ON activity(projectId);
    `,
  },
];
