const PATTERNS = {
  "0": "000110100", "1": "100100001", "2": "001100001", "3": "101100000", "4": "000110001",
  "5": "100110000", "6": "001110000", "7": "000100101", "8": "100100100", "9": "001100100",
  A: "100001001", B: "001001001", C: "101001000", D: "000011001", E: "100011000",
  F: "001011000", G: "000001101", H: "100001100", I: "001001100", J: "000011100",
  K: "100000011", L: "001000011", M: "101000010", N: "000010011", O: "100010010",
  P: "001010010", Q: "000000111", R: "100000110", S: "001000110", T: "000010110",
  U: "110000001", V: "011000001", W: "111000000", X: "010010001", Y: "110010000",
  Z: "011010000", "-": "010000101", ".": "110000100", " ": "011000100", "*": "010010100",
};

export default function Barcode({ value, height = 38 }) {
  const clean = String(value || "").toUpperCase().replace(/[^0-9A-Z\-. ]/g, "");
  const text = `*${clean || "DZORDER"}*`;
  const modules = [...text].map((char) => PATTERNS[char] || PATTERNS["-"]).join("0");

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex items-stretch bg-white" style={{ height }} dir="ltr">
        {[...modules].map((bit, index) => (
          <span
            key={index}
            style={{
              width: 2,
              backgroundColor: bit === "1" ? "#000" : "transparent",
            }}
          />
        ))}
      </div>
      <span className="num text-[10px] tracking-widest text-black" dir="ltr">
        {clean || "DZORDER"}
      </span>
    </div>
  );
}