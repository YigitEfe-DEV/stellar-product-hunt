import { productName } from "@/lib/brand";

// A slow comet that crosses the landing sky every so often, carrying the
// product name along its tail. CSS only, so it works with or without WebGL;
// it passes behind the universe scene (under its nebula clouds and the
// Stellar mark) and never takes the pointer. With reduced motion it stays
// parked in the sky. Decorative: hidden from assistive tech.

// Written the way the wordmark shows it ("stellar /hunt"): lowercase, the
// part after the slash set lighter. Taken from productName, so a rename
// carries over.
function cometName() {
  const [first, ...rest] = productName.split("/");
  return { word: first.trim().toLowerCase(), rest: rest.join("/").trim().toLowerCase() };
}

export function Comet() {
  const { word, rest } = cometName();
  return (
    <div className="comet" aria-hidden="true">
      <div className="comet-path">
        <div className="comet-flight">
          <span className="comet-tail">
            <span className="comet-name">
              {word}
              {rest ? <span className="comet-name-light"> /{rest}</span> : null}
            </span>
          </span>
          <span className="comet-head" />
        </div>
      </div>
    </div>
  );
}
