import BulkImport from "@/components/BulkImport";
import CollectionManager from "@/components/CollectionManager";

export default function CollectionPage() {
  return (
    <div className="collection-page">
      <div className="collection-intro">
        <span className="collection-kicker">TRAINER COLLECTION</span>
        <h1>My collection</h1>
        <p className="muted">
          Your Pokémon, saved on this device. Add a new catch or browse what you already own.
        </p>
      </div>
      <CollectionManager />
      <BulkImport />
    </div>
  );
}
