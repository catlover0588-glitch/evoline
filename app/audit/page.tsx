import CollectionAudit from "@/components/CollectionAudit";

export default function AuditPage() {
  return (
    <>
      <h1>Collection audit</h1>
      <p className="muted">
        A keep-or-transfer advisor for your storage. Set your thresholds and it flags the safe
        transfers — protecting Shinies, Hundos, Luckies and Shadows.
      </p>
      <CollectionAudit />
    </>
  );
}
