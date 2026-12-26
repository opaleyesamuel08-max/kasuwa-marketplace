// Code 39 narrow / wide element masks, starting with a bar.
const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%*";
const masks = [
  0x034, 0x121, 0x061, 0x160, 0x031, 0x130, 0x070, 0x025, 0x124, 0x064, 0x109,
  0x049, 0x148, 0x019, 0x118, 0x058, 0x00d, 0x10c, 0x04c, 0x01c, 0x103, 0x043,
  0x142, 0x013, 0x112, 0x052, 0x007, 0x106, 0x046, 0x016, 0x181, 0x0c1, 0x1c0,
  0x091, 0x190, 0x0d0, 0x085, 0x184, 0x0c4, 0x0a8, 0x0a2, 0x08a, 0x02a, 0x094,
];
export function Barcode({ value }: { value: string }) {
  let x = 12;
  const bars = [...("*" + value.toUpperCase() + "*")].flatMap((c) => {
    const mask = masks[alphabet.indexOf(c)],
      parts = [];
    for (let i = 8; i >= 0; i--) {
      const w = (mask >> i) & 1 ? 3 : 1;
      if (i % 2 === 0) parts.push(<rect key={x} x={x} width={w} height={46} />);
      x += w;
    }
    x++;
    return parts;
  });
  return (
    <svg
      role="img"
      aria-label={"Code 39 " + value}
      width="100%"
      style={{ maxWidth: 410, background: "white" }}
      viewBox={"0 0 " + (x + 12) + " 46"}
    >
      {bars}
    </svg>
  );
}
