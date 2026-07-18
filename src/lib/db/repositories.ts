import type { Db } from "./index";
import { getDb } from "./index";
import { newId, nowIso } from "../domain/util";
import {
  firstStageKey,
  getStage,
  WEBSITE_WORKFLOW,
} from "../domain/workflow";
import type {
  ActivityRecord,
  Claim,
  Decision,
  Deliverable,
  EvidenceItem,
  GateContext,
  Handoff,
  Page,
  Project,
  QaCheck,
  Workspace,
} from "../domain/types";
import type { ActivityKind, DeliverableStatus, PageState } from "../domain/enums";

/* ---- JSON (de)serialization helpers -------------------------------- */

function j<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}
const arr = (v: string): string[] => j<string[]>(v, []);

/* ---- Row mappers --------------------------------------------------- */
/* Using `any` for raw rows is contained to these mapper functions. */

function mapProject(r: Record<string, unknown>): Project {
  return {
    id: r.id as string,
    workspaceId: r.workspaceId as string,
    name: r.name as string,
    businessName: r.businessName as string,
    websiteUrl: (r.websiteUrl as string) ?? null,
    projectType: r.projectType as string,
    engagementObjective: r.engagementObjective as string,
    businessProblem: r.businessProblem as string,
    intendedOutcome: r.intendedOutcome as string,
    constraints: r.constraints as string,
    repositoryPath: r.repositoryPath as string,
    workflowKey: r.workflowKey as string,
    currentStageKey: r.currentStageKey as string,
    currentRoleKey: r.currentRoleKey as string,
    workflowStatus: r.workflowStatus as Project["workflowStatus"],
    fields: j<Record<string, string>>(r.fields as string, {}),
    createdAt: r.createdAt as string,
    updatedAt: r.updatedAt as string,
  };
}

function mapEvidence(r: Record<string, unknown>): EvidenceItem {
  return {
    id: r.id as string,
    projectId: r.projectId as string,
    title: r.title as string,
    evidenceType: r.evidenceType as EvidenceItem["evidenceType"],
    content: r.content as string,
    source: r.source as string,
    sourceUrl: (r.sourceUrl as string) ?? null,
    localFileRef: (r.localFileRef as string) ?? null,
    capturedAt: r.capturedAt as string,
    reliability: r.reliability as EvidenceItem["reliability"],
    verification: r.verification as EvidenceItem["verification"],
    serviceRelevance: arr(r.serviceRelevance as string),
    geographyRelevance: arr(r.geographyRelevance as string),
    tags: arr(r.tags as string),
    createdAt: r.createdAt as string,
  };
}

function mapClaim(r: Record<string, unknown>): Claim {
  return {
    id: r.id as string,
    projectId: r.projectId as string,
    text: r.text as string,
    status: r.status as Claim["status"],
    supportingEvidenceIds: arr(r.supportingEvidenceIds as string),
    contradictingEvidenceIds: arr(r.contradictingEvidenceIds as string),
    permittedUsage: r.permittedUsage as string,
    risk: r.risk as Claim["risk"],
    owner: r.owner as string,
    notes: r.notes as string,
    createdAt: r.createdAt as string,
    updatedAt: r.updatedAt as string,
  };
}

function mapDecision(r: Record<string, unknown>): Decision {
  return {
    id: r.id as string,
    projectId: r.projectId as string,
    question: r.question as string,
    decision: r.decision as string,
    rationale: r.rationale as string,
    decidingRoleKey: r.decidingRoleKey as string,
    supportingEvidenceIds: arr(r.supportingEvidenceIds as string),
    assumptions: arr(r.assumptions as string),
    downstreamImpact: r.downstreamImpact as string,
    approvalState: r.approvalState as Decision["approvalState"],
    revisions: j<Decision["revisions"]>(r.revisions as string, []),
    supersededByDecisionId: (r.supersededByDecisionId as string) ?? null,
    createdAt: r.createdAt as string,
    updatedAt: r.updatedAt as string,
  };
}

function mapDeliverable(r: Record<string, unknown>): Deliverable {
  return {
    id: r.id as string,
    projectId: r.projectId as string,
    type: r.type as string,
    title: r.title as string,
    roleKey: r.roleKey as string,
    status: r.status as Deliverable["status"],
    content: r.content as string,
    format: r.format as Deliverable["format"],
    sourceInputIds: arr(r.sourceInputIds as string),
    version: r.version as number,
    approvalState: r.approvalState as Deliverable["approvalState"],
    destination: r.destination as string,
    dependencies: arr(r.dependencies as string),
    createdAt: r.createdAt as string,
    updatedAt: r.updatedAt as string,
  };
}

function mapPage(r: Record<string, unknown>): Page {
  return {
    id: r.id as string,
    projectId: r.projectId as string,
    name: r.name as string,
    route: r.route as string,
    pageType: r.pageType as string,
    targetAudience: r.targetAudience as string,
    primaryUserIntent: r.primaryUserIntent as string,
    trafficSource: r.trafficSource as string,
    searchIntent: r.searchIntent as string,
    primaryCta: r.primaryCta as string,
    journeyRole: r.journeyRole as string,
    requiredEvidenceIds: arr(r.requiredEvidenceIds as string),
    proofRequirements: arr(r.proofRequirements as string),
    objectionsAddressed: arr(r.objectionsAddressed as string),
    sectionSequence: arr(r.sectionSequence as string),
    copyStatus: r.copyStatus as Page["copyStatus"],
    designStatus: r.designStatus as Page["designStatus"],
    buildStatus: r.buildStatus as Page["buildStatus"],
    qaStatus: r.qaStatus as Page["qaStatus"],
    dependencies: arr(r.dependencies as string),
    state: r.state as Page["state"],
    approvalState: r.approvalState as Page["approvalState"],
    createdAt: r.createdAt as string,
    updatedAt: r.updatedAt as string,
  };
}

function mapHandoff(r: Record<string, unknown>): Handoff {
  return {
    id: r.id as string,
    projectId: r.projectId as string,
    fromRoleKey: r.fromRoleKey as string,
    toRoleKey: r.toRoleKey as string,
    objective: r.objective as string,
    requiredInputs: arr(r.requiredInputs as string),
    completedInputs: arr(r.completedInputs as string),
    decisionsAlreadyMade: arr(r.decisionsAlreadyMade as string),
    openQuestions: arr(r.openQuestions as string),
    expectedOutputs: arr(r.expectedOutputs as string),
    completionCriteria: arr(r.completionCriteria as string),
    status: r.status as Handoff["status"],
    acknowledgedAt: (r.acknowledgedAt as string) ?? null,
    createdAt: r.createdAt as string,
  };
}

function mapQa(r: Record<string, unknown>): QaCheck {
  return {
    id: r.id as string,
    projectId: r.projectId as string,
    category: r.category as string,
    description: r.description as string,
    result: r.result as QaCheck["result"],
    severity: r.severity as QaCheck["severity"],
    evidence: r.evidence as string,
    owner: r.owner as string,
    resolution: r.resolution as string,
    pageId: (r.pageId as string) ?? null,
    createdAt: r.createdAt as string,
    updatedAt: r.updatedAt as string,
  };
}

/* ---- Activity ------------------------------------------------------ */

export function logActivity(
  db: Db,
  projectId: string,
  kind: ActivityKind,
  summary: string,
  entityType = "",
  entityId: string | null = null,
): void {
  db.prepare(
    `INSERT INTO activity (id, projectId, kind, summary, entityType, entityId, at)
     VALUES (@id, @projectId, @kind, @summary, @entityType, @entityId, @at)`,
  ).run({ id: newId("act"), projectId, kind, summary, entityType, entityId, at: nowIso() });
}

export function listActivity(projectId: string, limit = 50, db: Db = getDb()): ActivityRecord[] {
  return db
    .prepare(`SELECT * FROM activity WHERE projectId = ? ORDER BY at DESC LIMIT ?`)
    .all(projectId, limit)
    .map((r) => r as ActivityRecord);
}

/* ---- Workspaces ---------------------------------------------------- */

export function getOrCreateDefaultWorkspace(db: Db = getDb()): Workspace {
  const existing = db.prepare(`SELECT * FROM workspaces ORDER BY createdAt LIMIT 1`).get() as
    | Record<string, unknown>
    | undefined;
  if (existing) return existing as unknown as Workspace;
  const ws: Workspace = { id: newId("ws"), name: "Mosley Midland Studio", createdAt: nowIso() };
  db.prepare(`INSERT INTO workspaces (id, name, createdAt) VALUES (@id, @name, @createdAt)`).run(ws);
  return ws;
}

/* ---- Projects ------------------------------------------------------ */

export interface NewProjectData {
  name: string;
  businessName: string;
  websiteUrl: string | null;
  projectType: string;
  engagementObjective: string;
  businessProblem: string;
  intendedOutcome: string;
  constraints: string;
  repositoryPath: string;
  workflowKey: string;
}

export function createProject(data: NewProjectData, db: Db = getDb()): Project {
  const ws = getOrCreateDefaultWorkspace(db);
  const now = nowIso();
  const stageKey = firstStageKey();
  const roleKey = getStage(stageKey)!.roleKey;
  const project: Project = {
    id: newId("prj"),
    workspaceId: ws.id,
    fields: {},
    currentStageKey: stageKey,
    currentRoleKey: roleKey,
    workflowStatus: "active",
    createdAt: now,
    updatedAt: now,
    ...data,
  };
  db.prepare(
    `INSERT INTO projects (
      id, workspaceId, name, businessName, websiteUrl, projectType, engagementObjective,
      businessProblem, intendedOutcome, constraints, repositoryPath, workflowKey,
      currentStageKey, currentRoleKey, workflowStatus, fields, createdAt, updatedAt
    ) VALUES (
      @id, @workspaceId, @name, @businessName, @websiteUrl, @projectType, @engagementObjective,
      @businessProblem, @intendedOutcome, @constraints, @repositoryPath, @workflowKey,
      @currentStageKey, @currentRoleKey, @workflowStatus, @fieldsJson, @createdAt, @updatedAt
    )`,
  ).run({ ...project, fieldsJson: JSON.stringify(project.fields) });
  logActivity(db, project.id, "create", `Created project "${project.name}"`, "project", project.id);
  return project;
}

export function getProject(id: string, db: Db = getDb()): Project | null {
  const r = db.prepare(`SELECT * FROM projects WHERE id = ?`).get(id) as
    | Record<string, unknown>
    | undefined;
  return r ? mapProject(r) : null;
}

export function listProjects(db: Db = getDb()): Project[] {
  return db
    .prepare(`SELECT * FROM projects ORDER BY updatedAt DESC`)
    .all()
    .map((r) => mapProject(r as Record<string, unknown>));
}

export function saveProject(project: Project, db: Db = getDb()): void {
  db.prepare(
    `UPDATE projects SET
      name=@name, businessName=@businessName, websiteUrl=@websiteUrl, projectType=@projectType,
      engagementObjective=@engagementObjective, businessProblem=@businessProblem,
      intendedOutcome=@intendedOutcome, constraints=@constraints, repositoryPath=@repositoryPath,
      workflowKey=@workflowKey, currentStageKey=@currentStageKey, currentRoleKey=@currentRoleKey,
      workflowStatus=@workflowStatus, fields=@fieldsJson, updatedAt=@updatedAt
     WHERE id=@id`,
  ).run({ ...project, fieldsJson: JSON.stringify(project.fields), updatedAt: nowIso() });
}

export function setProjectField(projectId: string, key: string, value: string, db: Db = getDb()): Project {
  const project = getProject(projectId, db);
  if (!project) throw new Error(`Project not found: ${projectId}`);
  project.fields[key] = value;
  saveProject(project, db);
  logActivity(db, projectId, "edit", `Set field ${key}`, "project", projectId);
  return { ...project };
}

export function advanceStage(projectId: string, stageKey: string, roleKey: string, db: Db = getDb()): Project {
  const project = getProject(projectId, db);
  if (!project) throw new Error(`Project not found: ${projectId}`);
  project.currentStageKey = stageKey;
  project.currentRoleKey = roleKey;
  saveProject(project, db);
  logActivity(db, projectId, "handoff", `Advanced to ${stageKey}`, "project", projectId);
  return { ...project };
}

/* ---- Evidence ------------------------------------------------------ */

export function createEvidence(projectId: string, data: Omit<EvidenceItem, "id" | "projectId" | "capturedAt" | "createdAt"> & { capturedAt?: string }, db: Db = getDb()): EvidenceItem {
  const now = nowIso();
  const item: EvidenceItem = {
    id: newId("ev"),
    projectId,
    capturedAt: data.capturedAt ?? now,
    createdAt: now,
    ...data,
  };
  db.prepare(
    `INSERT INTO evidence (
      id, projectId, title, evidenceType, content, source, sourceUrl, localFileRef, capturedAt,
      reliability, verification, serviceRelevance, geographyRelevance, tags, createdAt
    ) VALUES (
      @id, @projectId, @title, @evidenceType, @content, @source, @sourceUrl, @localFileRef, @capturedAt,
      @reliability, @verification, @serviceRelevance, @geographyRelevance, @tags, @createdAt
    )`,
  ).run({
    ...item,
    serviceRelevance: JSON.stringify(item.serviceRelevance),
    geographyRelevance: JSON.stringify(item.geographyRelevance),
    tags: JSON.stringify(item.tags),
  });
  logActivity(db, projectId, "import", `Captured evidence "${item.title}"`, "evidence", item.id);
  return item;
}

export function listEvidence(projectId: string, db: Db = getDb()): EvidenceItem[] {
  return db
    .prepare(`SELECT * FROM evidence WHERE projectId = ? ORDER BY createdAt`)
    .all(projectId)
    .map((r) => mapEvidence(r as Record<string, unknown>));
}

/* ---- Claims -------------------------------------------------------- */

export function createClaim(projectId: string, data: Omit<Claim, "id" | "projectId" | "createdAt" | "updatedAt">, db: Db = getDb()): Claim {
  const now = nowIso();
  const claim: Claim = { id: newId("clm"), projectId, createdAt: now, updatedAt: now, ...data };
  db.prepare(
    `INSERT INTO claims (
      id, projectId, text, status, supportingEvidenceIds, contradictingEvidenceIds,
      permittedUsage, risk, owner, notes, createdAt, updatedAt
    ) VALUES (
      @id, @projectId, @text, @status, @supportingEvidenceIds, @contradictingEvidenceIds,
      @permittedUsage, @risk, @owner, @notes, @createdAt, @updatedAt
    )`,
  ).run({
    ...claim,
    supportingEvidenceIds: JSON.stringify(claim.supportingEvidenceIds),
    contradictingEvidenceIds: JSON.stringify(claim.contradictingEvidenceIds),
  });
  logActivity(db, projectId, "create", `Recorded claim "${claim.text.slice(0, 48)}"`, "claim", claim.id);
  return claim;
}

export function listClaims(projectId: string, db: Db = getDb()): Claim[] {
  return db
    .prepare(`SELECT * FROM claims WHERE projectId = ? ORDER BY createdAt`)
    .all(projectId)
    .map((r) => mapClaim(r as Record<string, unknown>));
}

export function updateClaim(id: string, patch: Partial<Claim>, db: Db = getDb()): Claim {
  const r = db.prepare(`SELECT * FROM claims WHERE id = ?`).get(id) as Record<string, unknown> | undefined;
  if (!r) throw new Error(`Claim not found: ${id}`);
  const claim = { ...mapClaim(r), ...patch, updatedAt: nowIso() };
  db.prepare(
    `UPDATE claims SET text=@text, status=@status, supportingEvidenceIds=@supportingEvidenceIds,
      contradictingEvidenceIds=@contradictingEvidenceIds, permittedUsage=@permittedUsage,
      risk=@risk, owner=@owner, notes=@notes, updatedAt=@updatedAt WHERE id=@id`,
  ).run({
    ...claim,
    supportingEvidenceIds: JSON.stringify(claim.supportingEvidenceIds),
    contradictingEvidenceIds: JSON.stringify(claim.contradictingEvidenceIds),
  });
  logActivity(db, claim.projectId, "status_change", `Claim → ${claim.status}`, "claim", id);
  return claim;
}

/* ---- Decisions ----------------------------------------------------- */

export function createDecision(projectId: string, data: Omit<Decision, "id" | "projectId" | "revisions" | "supersededByDecisionId" | "createdAt" | "updatedAt">, db: Db = getDb()): Decision {
  const now = nowIso();
  const decision: Decision = {
    id: newId("dec"),
    projectId,
    revisions: [],
    supersededByDecisionId: null,
    createdAt: now,
    updatedAt: now,
    ...data,
  };
  db.prepare(
    `INSERT INTO decisions (
      id, projectId, question, decision, rationale, decidingRoleKey, supportingEvidenceIds,
      assumptions, downstreamImpact, approvalState, revisions, supersededByDecisionId, createdAt, updatedAt
    ) VALUES (
      @id, @projectId, @question, @decision, @rationale, @decidingRoleKey, @supportingEvidenceIds,
      @assumptions, @downstreamImpact, @approvalState, @revisions, @supersededByDecisionId, @createdAt, @updatedAt
    )`,
  ).run({
    ...decision,
    supportingEvidenceIds: JSON.stringify(decision.supportingEvidenceIds),
    assumptions: JSON.stringify(decision.assumptions),
    revisions: JSON.stringify(decision.revisions),
  });
  logActivity(db, projectId, "create", `Recorded decision "${decision.question.slice(0, 48)}"`, "decision", decision.id);
  return decision;
}

export function listDecisions(projectId: string, db: Db = getDb()): Decision[] {
  return db
    .prepare(`SELECT * FROM decisions WHERE projectId = ? ORDER BY createdAt`)
    .all(projectId)
    .map((r) => mapDecision(r as Record<string, unknown>));
}

export function setDecisionApproval(id: string, approvalState: Decision["approvalState"], db: Db = getDb()): Decision {
  const r = db.prepare(`SELECT * FROM decisions WHERE id = ?`).get(id) as Record<string, unknown> | undefined;
  if (!r) throw new Error(`Decision not found: ${id}`);
  const decision = mapDecision(r);
  decision.approvalState = approvalState;
  decision.updatedAt = nowIso();
  db.prepare(`UPDATE decisions SET approvalState=@approvalState, updatedAt=@updatedAt WHERE id=@id`).run({
    id,
    approvalState,
    updatedAt: decision.updatedAt,
  });
  logActivity(db, decision.projectId, approvalState === "approved" ? "approve" : "status_change", `Decision → ${approvalState}`, "decision", id);
  return decision;
}

/* ---- Deliverables -------------------------------------------------- */

export function upsertDeliverable(projectId: string, data: Omit<Deliverable, "id" | "projectId" | "version" | "createdAt" | "updatedAt">, db: Db = getDb()): Deliverable {
  const now = nowIso();
  const existing = db.prepare(`SELECT * FROM deliverables WHERE projectId = ? AND type = ?`).get(projectId, data.type) as
    | Record<string, unknown>
    | undefined;

  if (existing) {
    const prev = mapDeliverable(existing);
    const contentChanged = prev.content !== data.content;
    const updated: Deliverable = {
      ...prev,
      ...data,
      version: contentChanged ? prev.version + 1 : prev.version,
      updatedAt: now,
    };
    db.prepare(
      `UPDATE deliverables SET title=@title, roleKey=@roleKey, status=@status, content=@content,
        format=@format, sourceInputIds=@sourceInputIds, version=@version, approvalState=@approvalState,
        destination=@destination, dependencies=@dependencies, updatedAt=@updatedAt WHERE id=@id`,
    ).run({
      ...updated,
      sourceInputIds: JSON.stringify(updated.sourceInputIds),
      dependencies: JSON.stringify(updated.dependencies),
    });
    logActivity(db, projectId, "edit", `Updated deliverable "${updated.title}"`, "deliverable", updated.id);
    return updated;
  }

  const deliverable: Deliverable = { id: newId("del"), projectId, version: 1, createdAt: now, updatedAt: now, ...data };
  db.prepare(
    `INSERT INTO deliverables (
      id, projectId, type, title, roleKey, status, content, format, sourceInputIds, version,
      approvalState, destination, dependencies, createdAt, updatedAt
    ) VALUES (
      @id, @projectId, @type, @title, @roleKey, @status, @content, @format, @sourceInputIds, @version,
      @approvalState, @destination, @dependencies, @createdAt, @updatedAt
    )`,
  ).run({
    ...deliverable,
    sourceInputIds: JSON.stringify(deliverable.sourceInputIds),
    dependencies: JSON.stringify(deliverable.dependencies),
  });
  logActivity(db, projectId, "create", `Created deliverable "${deliverable.title}"`, "deliverable", deliverable.id);
  return deliverable;
}

export function listDeliverables(projectId: string, db: Db = getDb()): Deliverable[] {
  return db
    .prepare(`SELECT * FROM deliverables WHERE projectId = ? ORDER BY createdAt`)
    .all(projectId)
    .map((r) => mapDeliverable(r as Record<string, unknown>));
}

export function getDeliverable(id: string, db: Db = getDb()): Deliverable | null {
  const r = db.prepare(`SELECT * FROM deliverables WHERE id = ?`).get(id) as Record<string, unknown> | undefined;
  return r ? mapDeliverable(r) : null;
}

export function setDeliverableStatus(
  id: string,
  status: DeliverableStatus,
  approvalState: Deliverable["approvalState"],
  db: Db = getDb(),
): Deliverable {
  const existing = getDeliverable(id, db);
  if (!existing) throw new Error(`Deliverable not found: ${id}`);
  existing.status = status;
  existing.approvalState = approvalState;
  existing.updatedAt = nowIso();
  db.prepare(`UPDATE deliverables SET status=@status, approvalState=@approvalState, updatedAt=@updatedAt WHERE id=@id`).run({
    id,
    status,
    approvalState,
    updatedAt: existing.updatedAt,
  });
  logActivity(db, existing.projectId, approvalState === "approved" ? "approve" : "status_change", `Deliverable "${existing.title}" → ${status}`, "deliverable", id);
  return existing;
}

/* ---- Pages --------------------------------------------------------- */

export function createPage(projectId: string, data: Omit<Page, "id" | "projectId" | "requiredEvidenceIds" | "copyStatus" | "designStatus" | "buildStatus" | "qaStatus" | "dependencies" | "approvalState" | "createdAt" | "updatedAt"> & Partial<Pick<Page, "copyStatus" | "designStatus" | "buildStatus" | "qaStatus" | "approvalState">>, db: Db = getDb()): Page {
  const now = nowIso();
  const page: Page = {
    id: newId("pg"),
    projectId,
    requiredEvidenceIds: [],
    copyStatus: "not_started",
    designStatus: "not_started",
    buildStatus: "not_started",
    qaStatus: "not_run",
    dependencies: [],
    approvalState: "pending",
    createdAt: now,
    updatedAt: now,
    ...data,
  };
  db.prepare(
    `INSERT INTO pages (
      id, projectId, name, route, pageType, targetAudience, primaryUserIntent, trafficSource,
      searchIntent, primaryCta, journeyRole, requiredEvidenceIds, proofRequirements,
      objectionsAddressed, sectionSequence, copyStatus, designStatus, buildStatus, qaStatus,
      dependencies, state, approvalState, createdAt, updatedAt
    ) VALUES (
      @id, @projectId, @name, @route, @pageType, @targetAudience, @primaryUserIntent, @trafficSource,
      @searchIntent, @primaryCta, @journeyRole, @requiredEvidenceIds, @proofRequirements,
      @objectionsAddressed, @sectionSequence, @copyStatus, @designStatus, @buildStatus, @qaStatus,
      @dependencies, @state, @approvalState, @createdAt, @updatedAt
    )`,
  ).run({
    ...page,
    requiredEvidenceIds: JSON.stringify(page.requiredEvidenceIds),
    proofRequirements: JSON.stringify(page.proofRequirements),
    objectionsAddressed: JSON.stringify(page.objectionsAddressed),
    sectionSequence: JSON.stringify(page.sectionSequence),
    dependencies: JSON.stringify(page.dependencies),
  });
  logActivity(db, projectId, "create", `Created page "${page.name}"`, "page", page.id);
  return page;
}

export function listPages(projectId: string, db: Db = getDb()): Page[] {
  return db
    .prepare(`SELECT * FROM pages WHERE projectId = ? ORDER BY createdAt`)
    .all(projectId)
    .map((r) => mapPage(r as Record<string, unknown>));
}

export function getPage(id: string, db: Db = getDb()): Page | null {
  const r = db.prepare(`SELECT * FROM pages WHERE id = ?`).get(id) as Record<string, unknown> | undefined;
  return r ? mapPage(r) : null;
}

export function savePage(page: Page, db: Db = getDb()): void {
  page.updatedAt = nowIso();
  db.prepare(
    `UPDATE pages SET name=@name, route=@route, pageType=@pageType, targetAudience=@targetAudience,
      primaryUserIntent=@primaryUserIntent, trafficSource=@trafficSource, searchIntent=@searchIntent,
      primaryCta=@primaryCta, journeyRole=@journeyRole, requiredEvidenceIds=@requiredEvidenceIds,
      proofRequirements=@proofRequirements, objectionsAddressed=@objectionsAddressed,
      sectionSequence=@sectionSequence, copyStatus=@copyStatus, designStatus=@designStatus,
      buildStatus=@buildStatus, qaStatus=@qaStatus, dependencies=@dependencies, state=@state,
      approvalState=@approvalState, updatedAt=@updatedAt WHERE id=@id`,
  ).run({
    ...page,
    requiredEvidenceIds: JSON.stringify(page.requiredEvidenceIds),
    proofRequirements: JSON.stringify(page.proofRequirements),
    objectionsAddressed: JSON.stringify(page.objectionsAddressed),
    sectionSequence: JSON.stringify(page.sectionSequence),
    dependencies: JSON.stringify(page.dependencies),
  });
}

export function setPageState(id: string, state: PageState, db: Db = getDb()): Page {
  const page = getPage(id, db);
  if (!page) throw new Error(`Page not found: ${id}`);
  page.state = state;
  savePage(page, db);
  logActivity(db, page.projectId, "status_change", `Page "${page.name}" → ${state}`, "page", id);
  return page;
}

/* ---- Handoffs ------------------------------------------------------ */

export function insertHandoff(handoff: Handoff, db: Db = getDb()): Handoff {
  db.prepare(
    `INSERT INTO handoffs (
      id, projectId, fromRoleKey, toRoleKey, objective, requiredInputs, completedInputs,
      decisionsAlreadyMade, openQuestions, expectedOutputs, completionCriteria, status,
      acknowledgedAt, createdAt
    ) VALUES (
      @id, @projectId, @fromRoleKey, @toRoleKey, @objective, @requiredInputs, @completedInputs,
      @decisionsAlreadyMade, @openQuestions, @expectedOutputs, @completionCriteria, @status,
      @acknowledgedAt, @createdAt
    )`,
  ).run({
    ...handoff,
    requiredInputs: JSON.stringify(handoff.requiredInputs),
    completedInputs: JSON.stringify(handoff.completedInputs),
    decisionsAlreadyMade: JSON.stringify(handoff.decisionsAlreadyMade),
    openQuestions: JSON.stringify(handoff.openQuestions),
    expectedOutputs: JSON.stringify(handoff.expectedOutputs),
    completionCriteria: JSON.stringify(handoff.completionCriteria),
  });
  logActivity(db, handoff.projectId, "handoff", `Handoff ${handoff.fromRoleKey} → ${handoff.toRoleKey}`, "handoff", handoff.id);
  return handoff;
}

export function listHandoffs(projectId: string, db: Db = getDb()): Handoff[] {
  return db
    .prepare(`SELECT * FROM handoffs WHERE projectId = ? ORDER BY createdAt`)
    .all(projectId)
    .map((r) => mapHandoff(r as Record<string, unknown>));
}

export function acknowledgeHandoff(id: string, db: Db = getDb()): Handoff {
  const r = db.prepare(`SELECT * FROM handoffs WHERE id = ?`).get(id) as Record<string, unknown> | undefined;
  if (!r) throw new Error(`Handoff not found: ${id}`);
  const handoff = mapHandoff(r);
  handoff.status = "acknowledged";
  handoff.acknowledgedAt = nowIso();
  db.prepare(`UPDATE handoffs SET status=@status, acknowledgedAt=@acknowledgedAt WHERE id=@id`).run({
    id,
    status: handoff.status,
    acknowledgedAt: handoff.acknowledgedAt,
  });
  logActivity(db, handoff.projectId, "handoff", `Handoff acknowledged`, "handoff", id);
  return handoff;
}

/* ---- QA ------------------------------------------------------------ */

export function createQaCheck(projectId: string, data: Omit<QaCheck, "id" | "projectId" | "createdAt" | "updatedAt">, db: Db = getDb()): QaCheck {
  const now = nowIso();
  const check: QaCheck = { id: newId("qa"), projectId, createdAt: now, updatedAt: now, ...data };
  db.prepare(
    `INSERT INTO qa_checks (
      id, projectId, category, description, result, severity, evidence, owner, resolution, pageId, createdAt, updatedAt
    ) VALUES (
      @id, @projectId, @category, @description, @result, @severity, @evidence, @owner, @resolution, @pageId, @createdAt, @updatedAt
    )`,
  ).run(check);
  logActivity(db, projectId, "create", `QA check "${check.description.slice(0, 40)}"`, "qa", check.id);
  return check;
}

export function listQaChecks(projectId: string, db: Db = getDb()): QaCheck[] {
  return db
    .prepare(`SELECT * FROM qa_checks WHERE projectId = ? ORDER BY createdAt`)
    .all(projectId)
    .map((r) => mapQa(r as Record<string, unknown>));
}

export function updateQaCheck(id: string, patch: Partial<QaCheck>, db: Db = getDb()): QaCheck {
  const r = db.prepare(`SELECT * FROM qa_checks WHERE id = ?`).get(id) as Record<string, unknown> | undefined;
  if (!r) throw new Error(`QA check not found: ${id}`);
  const check = { ...mapQa(r), ...patch, updatedAt: nowIso() };
  db.prepare(
    `UPDATE qa_checks SET category=@category, description=@description, result=@result, severity=@severity,
      evidence=@evidence, owner=@owner, resolution=@resolution, pageId=@pageId, updatedAt=@updatedAt WHERE id=@id`,
  ).run(check);
  logActivity(db, check.projectId, "status_change", `QA "${check.description.slice(0, 30)}" → ${check.result}`, "qa", id);
  return check;
}

/* ---- Gate context assembly ----------------------------------------- */

export function buildGateContext(projectId: string, db: Db = getDb()): GateContext {
  const project = getProject(projectId, db);
  if (!project) throw new Error(`Project not found: ${projectId}`);
  return {
    project,
    fields: project.fields,
    deliverables: listDeliverables(projectId, db),
    evidence: listEvidence(projectId, db),
    claims: listClaims(projectId, db),
    decisions: listDecisions(projectId, db),
    pages: listPages(projectId, db),
    handoffs: listHandoffs(projectId, db),
    qaChecks: listQaChecks(projectId, db),
  };
}

export { WEBSITE_WORKFLOW };
