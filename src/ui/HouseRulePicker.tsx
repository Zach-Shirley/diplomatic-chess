import { useState } from "react";
import { Scale } from "lucide-react";
import { preferredCastling, preferredStrict, setPreferredCastling, setPreferredStrict } from "../variant/diplomatic";

// Home screen: the house rules for new games (remembered on this device). Styled like the clock picker.
export function HouseRulePicker() {
  const [strict, setStrict] = useState(preferredStrict);
  const [castling, setCastling] = useState(preferredCastling);
  return (
    <div className="clock-pick" role="group" aria-label="House rules for new games">
      <span className="clock-pick-label">
        <Scale aria-hidden="true" size={16} />
        House rules
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={strict}
        data-house-rule="strict"
        title="Draw as soon as either player has no queen and no pawn left"
        onClick={() => {
          setStrict(!strict);
          setPreferredStrict(!strict);
        }}
      >
        Strict draws
      </button>
      <button
        type="button"
        role="switch"
        aria-checked={castling}
        data-house-rule="castling"
        title="Allow castling"
        onClick={() => {
          setCastling(!castling);
          setPreferredCastling(!castling);
        }}
      >
        Castling
      </button>
    </div>
  );
}
