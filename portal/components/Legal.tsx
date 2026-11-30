export default function Legal() {
  return (
    <footer className="legal">
      <div className="wrap">
        <p>
          Investments in film and television projects are speculative, illiquid and involve a high degree of risk,
          including the loss of your entire investment. Past results of any film or production company do not
          guarantee future results. Nothing in this portal is investment, tax or legal advice.
        </p>
        <p>
          No money or other consideration is being solicited for any offering marked &ldquo;Coming soon,&rdquo; and if
          sent in response, will not be accepted. No offer to buy securities can be accepted, and no part of the
          purchase price can be received, until an offering is open and its offering documents have been delivered.
          Any indication of interest involves no obligation or commitment of any kind.
        </p>
        <p>© {new Date().getFullYear()} Maru Studio · Dallas, Texas · Projects produced by SOMA Studios.</p>
      </div>
    </footer>
  );
}
