import CompletionMatrix from "@/components/CompletionMatrix";

export default function MatrixPage() {
  return (
    <>
      <h1>Completion matrix</h1>
      <p className="muted">
        Your collection measured across every dimension — caught, shiny, hundo, shundo, lucky,
        Shadow, Purified, XXL, XXS, Mega and Gigantamax.
      </p>
      <CompletionMatrix />
    </>
  );
}
