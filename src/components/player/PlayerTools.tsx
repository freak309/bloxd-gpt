import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Download, ImagePlus, Sparkles, UserRound } from "lucide-react";
import { extractBloxdName } from "@/lib/player-tools";

const card = "rounded-lg border border-border bg-card p-5";
const field =
  "w-full rounded-md border border-input bg-background p-2.5 text-sm outline-hidden focus:border-primary";
const button =
  "inline-flex items-center justify-center gap-2 rounded-sm bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40";
const tabs = [
  { id: "pfp", label: "PFP Maker" },
  { id: "nametag", label: "Name Tag Maker" },
  { id: "skin", label: "Skin Viewer" },
] as const;
type ToolTab = (typeof tabs)[number]["id"];
type Pose = "Stand" | "Wave" | "Cheer" | "Victory" | "Point" | "Think" | "Shrug" | "Chill";

const poses: Pose[] = ["Stand", "Wave", "Cheer", "Victory", "Point", "Think", "Shrug", "Chill"];
const nameColors = [
  "#d9f3ff",
  "#fff75a",
  "#bfff63",
  "#59f36d",
  "#55f2bd",
  "#53e9f2",
  "#5cbcff",
  "#d16aff",
  "#ff76ba",
  "#ff6268",
  "#ffad69",
];
const looks = [
  { label: "Aurora", background: "#1787d4", accent: "#8df5ff", frame: "#f6fbff" },
  { label: "Gold", background: "#e68a13", accent: "#ffe45b", frame: "#fff2aa" },
  { label: "Neon", background: "#6431d7", accent: "#fa5bd7", frame: "#f9eeff" },
  { label: "Forest", background: "#268353", accent: "#b9f45d", frame: "#e8ffca" },
] as const;

function useImage(url: string) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!url) {
      setImage(null);
      setError("");
      return;
    }
    const next = new Image();
    next.onload = () => {
      setImage(next);
      setError("");
    };
    next.onerror = () => {
      setImage(null);
      setError("That image could not be opened.");
    };
    next.src = url;
    return () => {
      next.onload = null;
      next.onerror = null;
    };
  }, [url]);

  return { image, error };
}

function fileUrl(
  event: ChangeEvent<HTMLInputElement>,
  setUrl: (url: string) => void,
  setError: (error: string) => void,
) {
  const file = event.target.files?.[0];
  if (!file) return;
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    setError("Choose a PNG, JPG or WebP image.");
    return;
  }
  if (file.size > 8 * 1024 * 1024) {
    setError("Choose an image smaller than 8 MB.");
    return;
  }
  setError("");
  setUrl(URL.createObjectURL(file));
}

function useObjectUrl(url: string) {
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
}

function drawAvatar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  pose: Pose,
  skin: string,
  clothes: string,
  hair: string,
  image: HTMLImageElement | null,
) {
  if (image) {
    const box = size * 0.88;
    const ratio = Math.min(box / image.width, box / image.height);
    const width = image.width * ratio;
    const height = image.height * ratio;
    ctx.drawImage(image, x - width / 2, y - height / 2, width, height);
    return;
  }
  const u = size / 12;
  const cx = x;
  const top = y - size * 0.48;
  const bodyY = top + u * 3.8;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#18202b";
  ctx.fillRect(cx - u * 2.2, bodyY + u * 3.8, u * 1.8, u * 3.2);
  ctx.fillRect(cx + u * 0.4, bodyY + u * 3.8, u * 1.8, u * 3.2);
  ctx.fillStyle = "#43312b";
  ctx.fillRect(cx - u * 2.25, bodyY + u * 6.5, u * 2, u * 0.8);
  ctx.fillRect(cx + u * 0.25, bodyY + u * 6.5, u * 2, u * 0.8);
  ctx.fillStyle = clothes;
  ctx.fillRect(cx - u * 2.5, bodyY, u * 5, u * 4.2);
  ctx.fillStyle = skin;
  const armColor = skin;
  if (pose === "Wave" || pose === "Cheer" || pose === "Victory") {
    ctx.save();
    ctx.translate(cx + u * 2.2, bodyY + u * 0.5);
    ctx.rotate(pose === "Wave" ? -0.75 : -1.05);
    ctx.fillStyle = armColor;
    ctx.fillRect(0, -u * 0.8, u * 1.6, u * 3.8);
    ctx.restore();
  } else {
    ctx.fillRect(cx + u * 2.5, bodyY + u * 0.2, u * 1.5, u * 3.5);
  }
  if (pose === "Cheer" || pose === "Victory" || pose === "Shrug") {
    ctx.save();
    ctx.translate(cx - u * 2.2, bodyY + u * 0.4);
    ctx.rotate(0.95);
    ctx.fillRect(0, -u * 0.8, u * 1.5, u * 3.6);
    ctx.restore();
  } else {
    ctx.fillRect(cx - u * 4, bodyY + u * 0.2, u * 1.5, u * 3.5);
  }
  ctx.fillRect(cx - u * 1.9, top + u * 0.5, u * 3.8, u * 3.8);
  ctx.fillStyle = hair;
  ctx.fillRect(cx - u * 1.9, top + u * 0.5, u * 3.8, u * 1.1);
  ctx.fillRect(cx + u * 1.15, top + u * 0.8, u * 0.75, u * 2.5);
  ctx.fillStyle = "#292536";
  ctx.fillRect(cx - u * 1.05, top + u * 2, u * 0.55, u * 0.65);
  ctx.fillRect(cx + u * 0.5, top + u * 2, u * 0.55, u * 0.65);
  ctx.fillStyle = "rgba(255,255,255,.25)";
  ctx.fillRect(cx - u * 1.9, top + u * 0.5, u * 0.45, u * 3.8);
  ctx.restore();
}

function drawPfp(
  canvas: HTMLCanvasElement,
  name: string,
  lookIndex: number,
  frame: boolean,
  badge: string,
  image: HTMLImageElement | null,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const size = 640;
  ctx.clearRect(0, 0, size, size);
  const look = looks[lookIndex] ?? looks[0]!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 20, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, look.accent);
  gradient.addColorStop(1, look.background);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2, size / 2);
  for (let i = 0; i < 16; i++) {
    ctx.rotate((Math.PI * 2) / 16);
    ctx.fillStyle = "rgba(255,255,255,.12)";
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.lineTo(-170, -320);
    ctx.lineTo(170, -320);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(320, 320, 258, 0, Math.PI * 2);
  ctx.fillStyle = "#171b29";
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(320, 320, 236, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "#1c2636";
  ctx.fillRect(84, 84, 472, 472);
  drawAvatar(ctx, 320, 324, 440, "Wave", "#dca87f", "#9d3f3b", "#4b3028", image);
  ctx.restore();
  if (frame) {
    ctx.beginPath();
    ctx.arc(320, 320, 257, 0, Math.PI * 2);
    ctx.strokeStyle = look.frame;
    ctx.lineWidth = 18;
    ctx.stroke();
  }
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  ctx.font = "900 76px system-ui, sans-serif";
  ctx.strokeStyle = "#211707";
  ctx.lineWidth = 18;
  ctx.strokeText(name || "YOU", 320, 568, 500);
  ctx.fillStyle = "#ffd434";
  ctx.fillText(name || "YOU", 320, 568, 500);
  if (badge) {
    ctx.font = "bold 20px system-ui, sans-serif";
    const width = Math.max(100, ctx.measureText(badge).width + 34);
    ctx.fillStyle = "rgba(13,18,29,.88)";
    ctx.fillRect(320 - width / 2, 592, width, 32);
    ctx.fillStyle = "#f4f7ff";
    ctx.fillText(badge, 320, 615, width - 12);
  }
}

function drawNameTag(
  canvas: HTMLCanvasElement,
  name: string,
  color: string,
  badge: string,
  secondLine: string,
  scale: number,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const width = 960;
  const height = secondLine || badge ? 280 : 220;
  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.scale(scale, scale);
  ctx.clearRect(0, 0, width, height);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const fontSize = Math.min(110, 630 / Math.max(name.length, 4));
  ctx.font = `900 ${fontSize}px system-ui, sans-serif`;
  ctx.lineJoin = "round";
  ctx.lineWidth = 18;
  ctx.strokeStyle = "#090d14";
  ctx.shadowColor = "rgba(0,0,0,.4)";
  ctx.shadowBlur = 12;
  ctx.strokeText(name || "Player", width / 2, 112, 680);
  ctx.shadowBlur = 0;
  ctx.fillStyle = color;
  ctx.fillText(name || "Player", width / 2, 112, 680);
  let nextY = 194;
  if (badge) {
    ctx.font = "bold 24px system-ui, sans-serif";
    const badgeWidth = Math.min(300, ctx.measureText(badge).width + 42);
    ctx.fillStyle = "#202a3a";
    ctx.strokeStyle = "#f0f3ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(width / 2 - badgeWidth / 2, 158, badgeWidth, 42, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.fillText(badge, width / 2, 180, badgeWidth - 16);
    nextY = 232;
  }
  if (secondLine) {
    ctx.font = "bold 30px system-ui, sans-serif";
    ctx.strokeStyle = "#090d14";
    ctx.lineWidth = 8;
    ctx.strokeText(secondLine, width / 2, nextY, 700);
    ctx.fillStyle = "#f2f5fc";
    ctx.fillText(secondLine, width / 2, nextY, 700);
  }
}

function drawSkin(
  canvas: HTMLCanvasElement,
  name: string,
  pose: Pose,
  skin: string,
  clothes: string,
  hair: string,
  image: HTMLImageElement | null,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const width = 520;
  const height = 680;
  canvas.width = width;
  canvas.height = height;
  ctx.clearRect(0, 0, width, height);
  for (let y = 0; y < height; y += 24) {
    for (let x = 0; x < width; x += 24) {
      ctx.fillStyle = (x / 24 + y / 24) % 2 ? "#202b3d" : "#182131";
      ctx.fillRect(x, y, 24, 24);
    }
  }
  drawAvatar(ctx, width / 2, 360, 440, pose, skin, clothes, hair, image);
  ctx.fillStyle = "rgba(10,14,24,.82)";
  ctx.fillRect(0, 620, width, 60);
  ctx.fillStyle = "#f4f7ff";
  ctx.font = "bold 22px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(name || "Your Bloxd avatar", width / 2, 658, 470);
}

function downloadCanvas(canvas: HTMLCanvasElement, filename: string) {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }, "image/png");
}

async function copyCanvas(canvas: HTMLCanvasElement) {
  if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
    throw new Error("Copying images is not supported in this browser. Download the PNG instead.");
  }
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error("Could not prepare the picture for copying."));
    }, "image/png");
  });
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
}

function PlayerInput({ onName }: { onName: (name: string) => void }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  return (
    <form
      className={`${card} grid gap-3 sm:grid-cols-[1fr_auto]`}
      onSubmit={(event) => {
        event.preventDefault();
        const name = extractBloxdName(value);
        if (!name) {
          setError("Enter a Bloxd username or a bloxd.io/player/... link.");
          return;
        }
        setError("");
        onName(name);
      }}
    >
      <label
        className="block space-y-2 text-sm font-bold sm:col-span-2"
        htmlFor="bloxd-player-name"
      >
        Your Bloxd name or profile link
      </label>
      <input
        id="bloxd-player-name"
        className={field}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="e.g. _Crafty or bloxd.io/player/..."
        maxLength={200}
      />
      <button className={button} type="submit">
        <UserRound size={16} />
        Use my name
      </button>
      {error && (
        <p className="text-sm text-destructive sm:col-span-2" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

function ImageUpload({
  onSelect,
  imageUrl,
  error,
}: {
  onSelect: (event: ChangeEvent<HTMLInputElement>) => void;
  imageUrl: string;
  error: string;
}) {
  return (
    <div>
      <label className="block cursor-pointer rounded-md border border-dashed border-primary/50 bg-primary/5 p-3 text-center text-xs font-semibold text-muted-foreground">
        <ImagePlus className="mx-auto mb-1 h-5 w-5 text-primary" />
        Upload an avatar image (PNG, JPG or WebP, max 8 MB)
        <input
          type="file"
          className="sr-only"
          accept="image/png,image/jpeg,image/webp"
          onChange={onSelect}
        />
      </label>
      {imageUrl && <p className="mt-1 text-[11px] text-muted-foreground">Custom image loaded.</p>}
      {error && (
        <p className="mt-1 text-xs text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function PfpMaker() {
  const [playerName, setPlayerName] = useState("");
  const [name, setName] = useState("YOU");
  const [look, setLook] = useState(0);
  const [frame, setFrame] = useState(true);
  const [badge, setBadge] = useState("Bloxd GPT");
  const [imageUrl, setImageUrl] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const { image } = useImage(imageUrl);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useObjectUrl(imageUrl);
  useEffect(() => {
    if (canvasRef.current) drawPfp(canvasRef.current, name, look, frame, badge, image);
  }, [name, look, frame, badge, image]);
  return (
    <div className="space-y-5">
      <PlayerInput
        onName={(next) => {
          setPlayerName(next);
          setName(next);
        }}
      />
      <p className="-mt-3 text-xs text-muted-foreground">
        The player name is used as text. Upload an avatar image if you want your own look in the
        picture.
      </p>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(280px,420px)_minmax(0,1fr)]">
        <section className={`${card} space-y-4`}>
          <canvas
            ref={canvasRef}
            width={640}
            height={640}
            aria-label="Profile picture preview"
            className="mx-auto aspect-square w-full max-w-[420px] rounded-md"
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              className={button}
              onClick={() =>
                canvasRef.current &&
                downloadCanvas(canvasRef.current, `${playerName || "bloxd"}-pfp.png`)
              }
            >
              <Download size={16} />
              Download PNG
            </button>
            <button
              type="button"
              className="rounded-sm border border-border px-4 py-2.5 text-sm font-bold hover:border-primary"
              onClick={() => {
                if (!canvasRef.current) return;
                void copyCanvas(canvasRef.current)
                  .then(() => setCopyMessage("Picture copied."))
                  .catch((error: unknown) =>
                    setCopyMessage(
                      error instanceof Error ? error.message : "Could not copy the picture.",
                    ),
                  );
              }}
            >
              Copy picture
            </button>
          </div>
          {copyMessage && (
            <p role="status" className="text-xs text-muted-foreground">
              {copyMessage}
            </p>
          )}
        </section>
        <section className={`${card} space-y-5`}>
          <div>
            <h2 className="text-lg font-bold">Make your profile picture</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Choose a look, edit the label and save a PNG.
            </p>
          </div>
          <label className="block space-y-2 text-sm font-bold">
            Text on picture
            <input
              className={field}
              value={name}
              onChange={(event) => setName(event.target.value.slice(0, 18))}
              maxLength={18}
            />
          </label>
          <ImageUpload
            imageUrl={imageUrl}
            error={uploadError}
            onSelect={(event) => fileUrl(event, setImageUrl, setUploadError)}
          />
          <fieldset>
            <legend className="mb-2 text-sm font-bold">Background template</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {looks.map((item, index) => (
                <button
                  key={item.label}
                  type="button"
                  aria-pressed={look === index}
                  onClick={() => setLook(index)}
                  className={`rounded-md border p-3 text-xs font-bold ${look === index ? "border-primary ring-2 ring-primary/40" : "border-border"}`}
                >
                  <span
                    className="mb-2 block h-8 rounded-sm"
                    style={{
                      background: `linear-gradient(135deg, ${item.background}, ${item.accent})`,
                    }}
                  />
                  {item.label}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="block space-y-2 text-sm font-bold">
            Small tag
            <input
              className={field}
              value={badge}
              onChange={(event) => setBadge(event.target.value.slice(0, 18))}
              maxLength={18}
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={frame}
              onChange={(event) => setFrame(event.target.checked)}
            />
            Show bright frame
          </label>
        </section>
      </div>
    </div>
  );
}

function NameTagMaker() {
  const [name, setName] = useState("Player");
  const [color, setColor] = useState(nameColors[0]!);
  const [badge, setBadge] = useState("");
  const [secondLine, setSecondLine] = useState("");
  const [scale, setScale] = useState(4);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (canvasRef.current) drawNameTag(canvasRef.current, name, color, badge, secondLine, scale);
  }, [name, color, badge, secondLine, scale]);
  return (
    <div className="space-y-5">
      <PlayerInput onName={setName} />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className={`${card} space-y-4`}>
          <div className="flex min-h-56 items-center justify-center overflow-hidden rounded-md bg-[linear-gradient(45deg,#222c3d_25%,transparent_25%,transparent_75%,#222c3d_75%),linear-gradient(45deg,#222c3d_25%,#182131_25%,#182131_75%,#222c3d_75%)] bg-[length:24px_24px] bg-[position:0_0,12px_12px] p-4">
            <canvas
              ref={canvasRef}
              width={960}
              height={220}
              aria-label="Name tag preview"
              className="h-auto max-h-60 max-w-full"
            />
          </div>
          <button
            type="button"
            className={`${button} w-full`}
            onClick={() =>
              canvasRef.current &&
              downloadCanvas(canvasRef.current, `${name || "bloxd"}-nametag.png`)
            }
          >
            <Download size={16} />
            Download PNG
          </button>
        </section>
        <section className={`${card} space-y-4`}>
          <label className="block space-y-2 text-sm font-bold">
            Name
            <input
              className={field}
              value={name}
              onChange={(event) => setName(event.target.value.slice(0, 24))}
              maxLength={24}
            />
          </label>
          <fieldset>
            <legend className="mb-2 text-sm font-bold">Name colour</legend>
            <div className="flex flex-wrap gap-2">
              {nameColors.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-label={`Use ${value} name colour`}
                  aria-pressed={color === value}
                  onClick={() => setColor(value)}
                  className={`h-9 w-9 rounded-md border-2 ${color === value ? "border-primary ring-2 ring-primary/40" : "border-transparent"}`}
                  style={{ backgroundColor: value }}
                />
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-bold">Rank badge</legend>
            <div className="flex flex-wrap gap-2">
              {["", "YouTuber", "Super", "Creator I", "Creator II", "Creator III", "Developer"].map(
                (item) => (
                  <button
                    key={item || "none"}
                    type="button"
                    aria-pressed={badge === item}
                    onClick={() => setBadge(item)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${badge === item ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground"}`}
                  >
                    {item || "None"}
                  </button>
                ),
              )}
            </div>
          </fieldset>
          <label className="block space-y-2 text-sm font-bold">
            Second line (optional)
            <input
              className={field}
              value={secondLine}
              onChange={(event) => setSecondLine(event.target.value.slice(0, 32))}
              placeholder="e.g. 24 wins"
              maxLength={32}
            />
          </label>
          <fieldset>
            <legend className="mb-2 text-sm font-bold">Download size</legend>
            <div className="flex gap-2">
              {[2, 4, 6].map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={scale === value}
                  onClick={() => setScale(value)}
                  className={`rounded-full border px-3 py-2 text-xs font-bold ${scale === value ? "border-primary text-primary" : "border-border text-muted-foreground"}`}
                >
                  {value}×
                </button>
              ))}
            </div>
          </fieldset>
        </section>
      </div>
    </div>
  );
}

function SkinViewer() {
  const [playerName, setPlayerName] = useState("");
  const [label, setLabel] = useState("");
  const [pose, setPose] = useState<Pose>("Stand");
  const [skin, setSkin] = useState("#dca87f");
  const [clothes, setClothes] = useState("#9d3f3b");
  const [hair, setHair] = useState("#4b3028");
  const [imageUrl, setImageUrl] = useState("");
  const [uploadError, setUploadError] = useState("");
  const { image } = useImage(imageUrl);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useObjectUrl(imageUrl);
  useEffect(() => {
    if (canvasRef.current) drawSkin(canvasRef.current, label, pose, skin, clothes, hair, image);
  }, [label, pose, skin, clothes, hair, image]);
  return (
    <div className="space-y-5">
      <PlayerInput
        onName={(name) => {
          setPlayerName(name);
          setLabel(name);
        }}
      />
      <div className="rounded-md border border-accent/30 bg-accent/5 p-3 text-xs leading-relaxed text-muted-foreground">
        This preview is generated in your browser. Automatic player-skin lookup is not connected
        yet. Upload a player image to show that look here, or customize the sample avatar below.
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(280px,420px)_minmax(0,1fr)]">
        <section className={`${card} space-y-4`}>
          <canvas
            ref={canvasRef}
            width={520}
            height={680}
            aria-label="Bloxd-style avatar preview"
            className="mx-auto w-full max-w-[420px] rounded-md"
          />
          <button
            type="button"
            className={`${button} w-full`}
            onClick={() =>
              canvasRef.current &&
              downloadCanvas(canvasRef.current, `${playerName || "bloxd"}-skin.png`)
            }
          >
            <Download size={16} />
            Download PNG
          </button>
        </section>
        <section className={`${card} space-y-5`}>
          <fieldset>
            <legend className="mb-2 text-sm font-bold">Pose</legend>
            <div className="flex flex-wrap gap-2">
              {poses.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={pose === value}
                  onClick={() => setPose(value)}
                  className={`rounded-full border px-3 py-2 text-xs font-semibold ${pose === value ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground"}`}
                >
                  {value}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-bold">Avatar colors</legend>
            <div className="space-y-3">
              {" "}
              {[
                { label: "Skin", value: skin, update: setSkin },
                { label: "Shirt", value: clothes, update: setClothes },
                { label: "Hair", value: hair, update: setHair },
              ].map(({ label: colorLabel, value, update }) => (
                <label
                  key={colorLabel}
                  className="flex items-center justify-between gap-3 text-sm font-semibold"
                >
                  {colorLabel}
                  <input
                    aria-label={`${colorLabel} color`}
                    type="color"
                    value={value}
                    onChange={(event) => update(event.target.value)}
                    className="h-9 w-14 cursor-pointer rounded border border-border bg-background p-1"
                  />
                </label>
              ))}
            </div>
          </fieldset>
          <ImageUpload
            imageUrl={imageUrl}
            error={uploadError}
            onSelect={(event) => fileUrl(event, setImageUrl, setUploadError)}
          />
          <p className="text-xs text-muted-foreground">
            You can upload a player picture to show it in the preview. The image stays on your
            device.
          </p>
        </section>
      </div>
    </div>
  );
}

export default function PlayerTools({ initialTab }: { initialTab: string | undefined }) {
  const [active, setActive] = useState<ToolTab>(
    tabs.find((tab) => tab.id === initialTab)?.id ?? "pfp",
  );
  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border px-4 py-5 sm:px-8">
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          <a href="/" className="text-sm font-bold text-primary">
            ← Bloxd GPT
          </a>
          <span className="text-muted-foreground">/</span>
          <h1 className="font-display text-sm sm:text-base">Player Tools</h1>
          <span className="ml-auto hidden items-center gap-1 rounded-sm border border-accent/40 px-2 py-1 text-[10px] font-bold uppercase text-accent sm:inline-flex">
            <Sparkles size={12} />
            Make · Preview · Save
          </span>
        </div>
      </header>
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-8">
        <div>
          <h2 className="text-2xl font-bold">Make something for your Bloxd player</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Create a profile picture or name tag, or preview a custom blocky avatar.
          </p>
        </div>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Player tools">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active === tab.id}
              onClick={() => setActive(tab.id)}
              className={`rounded-sm border px-4 py-2 text-sm font-bold ${active === tab.id ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary/60 hover:text-foreground"}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {active === "pfp" ? <PfpMaker /> : active === "nametag" ? <NameTagMaker /> : <SkinViewer />}
      </div>
    </main>
  );
}
