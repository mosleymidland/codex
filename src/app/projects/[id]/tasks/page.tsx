import { notFound } from "next/navigation";
import { buildGateContext, getProject } from "@/lib/db/repositories";
import { generateAgentTaskPacket, agentTaskToMarkdown } from "@/lib/domain/agentTask";
import { generateTaskPacketAction } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function TasksPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getProject(id)) notFound();
  const ctx = buildGateContext(id);
  const packet = generateAgentTaskPacket("technical", ctx);
  const markdown = agentTaskToMarkdown(packet);

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Agent Task Packet</div>
          <h1>Build-agent brief</h1>
          <p className="lede">
            A self-contained brief for a VS Code coding agent. It carries the approved
            inputs, settled decisions, and prohibited assumptions so the agent never
            rediscovers strategy.
          </p>
        </div>
        <form action={generateTaskPacketAction}>
          <input type="hidden" name="projectId" value={id} />
          <input type="hidden" name="stageKey" value="technical" />
          <button className="btn primary" type="submit">
            Save to repository (tasks/build-site.md)
          </button>
        </form>
      </div>

      <div className="grid cols-3" style={{ marginBottom: 16 }}>
        <div className="card">
          <h3>Approved inputs</h3>
          <ul className="muted mono" style={{ paddingLeft: 16, fontSize: "0.78rem" }}>
            {packet.approvedInputs.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3>Existing decisions</h3>
          <ul className="muted" style={{ paddingLeft: 16, fontSize: "0.82rem" }}>
            {packet.existingDecisions.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
            {packet.existingDecisions.length === 0 ? <li className="faint">none</li> : null}
          </ul>
        </div>
        <div className="card">
          <h3>Prohibited assumptions</h3>
          <ul style={{ paddingLeft: 16, fontSize: "0.82rem", color: "var(--danger)" }}>
            {packet.prohibitedAssumptions.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
            {packet.prohibitedAssumptions.length === 0 ? <li className="faint">none</li> : null}
          </ul>
        </div>
      </div>

      <div className="card">
        <div className="row spread">
          <h3>Markdown (copy into VS Code)</h3>
          <span className="faint" style={{ fontSize: "0.8rem" }}>
            Validation: {packet.validationCommands.join(" · ")}
          </span>
        </div>
        <pre className="doc">{markdown}</pre>
      </div>
    </>
  );
}
