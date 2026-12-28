import { alignCamera } from "./camera.js";
import { createShot } from "./shot.js";
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  FiArrowUpRight,
  FiArrowRight,
  FiArrowLeft,
  FiArrowDown,
  FiChevronDown,
  FiMenu,
  FiX,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import "@fontsource/bodoni-moda/latin-400.css";
import "@fontsource/bodoni-moda/latin-400-italic.css";
import "@fontsource/dm-sans/latin-400.css";
import "./style.css";
import logo from "/Comfort_Home_logo_dark.png";

const phone = (import.meta.env.VITE_WHATSAPP_NUMBER || "").replace(/\D/g, "");
const items = [
  {
    name: "Perde",
    image: "curtains",
    title: "Perde",
    subtitle: "sipas masës",
    cta: "Shiko perdet",
    intro:
      "Zgjidhni sa dritë dëshironi në dhomë. Ne i qepim perdet sipas përmasave të dritares suaj.",
    desc: "Nga perdet e holla që zbusin dritën e mëngjesit deri te ato që errësojnë dhomën, ju ndihmojmë të zgjidhni pëlhurën, palat dhe gjatësinë.",
    options: ["Perde të tejdukshme", "Perde linoje", "Perde errësuese"],
    hint: "Gjerësia e shinës dhe gjatësia e perdes në cm, ngjyra…",
  },
  {
    name: "Çarçafë dhe mbulesa",
    image: "bed",
    title: "Çarçafë",
    subtitle: "me porosi",
    cta: "Shiko setet",
    intro:
      "Qepim çarçafë dhe mbulesa sipas gjerësisë, gjatësisë dhe lartësisë së dyshekut tuaj.",
    desc: "Mund të porositni një çarçaf me llastik, një mbulesë dysheku ose një set të plotë me këllëfë jastëku. Ngjyrat dhe detajet e qepjes i zgjidhni ju.",
    options: ["Çarçaf me llastik", "Mbulesë dysheku", "Set i plotë çarçafësh"],
    hint: "Gjerësia, gjatësia dhe lartësia e dyshekut në cm, ngjyra…",
  },
  {
    name: "Produkte për bebe",
    image: "baby",
    title: "Produkte",
    subtitle: "për bebe",
    cta: "Shiko veshjet",
    intro:
      "Punojmë me dorë produkte nga më të nrdyshëmet, të buta për ditët e para të bebes.",
    desc: "Zgjidhni produktet tuaja të preferuara për beben, nga batanijet dhe mbështjellëset, te kapuçët, papuçet, lodrat dhe aksesorët. Na tregoni modelin, masën dhe ngjyrën që dëshironi për të krijuar kombinimin tuaj ideal.",
    options: [
      "Kominoshe",
      "Kapuçë dhe papuçe",
      "Batanije dhe mbështjellëse",
      "Përparëse për bebe",
      "Mbajtëse biberoni",
      "Lodra prej pelushi",
      "Fole për bebe",
      "Sete tekstili për krevat",
      "Aksesorë për bebe",
      "Komplete dhuratash për bebe",
    ],
    hint: "Masa e bebes, ngjyra, inicialet…",
  },
];
function Brand() {
  return (
    <button
      className="brand"
      onClick={() => go(0)}
      aria-label="Comfort Home - Kryefaqja"
    >
      <img src={logo} alt="logo" />
      <p style={{ fontSize: 20 }}>Comfort Home</p>
    </button>
  );
}
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function go(n) {
  scrollTo({
    top:
      (n *
        (document.querySelector("main").offsetHeight -
          document.querySelector(".stage").offsetHeight)) /
      2,
    behavior: reduced.matches ? "instant" : "smooth",
  });
}
function App() {
  const [active, set] = useState(0),
    [menu, toggle] = useState(false),
    [panel, open] = useState(null);
  const stage = useRef(),
    dialog = useRef();
  useEffect(() => {
    const el = stage.current;
    const [left, right] = el.querySelectorAll(".window .scene");
    const canvas = el.querySelector("canvas");
    const shade = el.querySelector(".roomShade");
    const finalShade = el.querySelector(".finalShade");
    const baseShade = el.querySelector(".shade");
    const narrow = matchMedia("(max-aspect-ratio: 1/1)");
    const ramp = (x) => {
      x = Math.max(0, Math.min(1, x));
      return x * x * (3 - 2 * x);
    };
    let frame = 0,
      last = -1,
      shown = 0,
      shot,
      position,
      previous = 0;
    function schedule() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function loadShot() {
      shot?.dispose();
      shown = 0;
      shot = createShot(canvas, narrow.matches, (n) => {
        shown = n;
        canvas.dataset.frame = n;
        schedule();
      });
      schedule();
    }
    function paint(now) {
      frame = 0;
      const target = Math.min(
        2,
        Math.max(
          0,
          (2 * scrollY) / (el.parentElement.offsetHeight - el.clientHeight),
        ),
      );
      // Smooth single wheel ticks, with no queued playback or overshoot.
      const dt = previous ? Math.min(now - previous, 40) : 16;
      if (reduced.matches || position === undefined) position = target;
      else position += (target - position) * (1 - Math.exp(-dt / 45));
      if (Math.abs(position - target) < 0.00035) {
        position = target;
        previous = 0;
      } else {
        previous = now;
        schedule();
      }
      const pos = reduced.matches ? Math.round(target) : position;
      const a = ramp((pos - 0.06) / 0.82);
      const distance = Math.max(0, Math.min(1, (pos - 1.015) / 0.97));
      // Smooth entry and exit, with a nearly constant speed through the middle.
      const ease = (u) =>
        u < 0.16
          ? (u * u) / 0.2688
          : u > 0.84
            ? 1 - ((1 - u) * (1 - u)) / 0.2688
            : (u - 0.08) / 0.84;
      const exact = 120 * ease(distance);
      const wanted = Math.floor(exact + 1e-6);
      shot.seek(wanted);
      alignCamera(
        canvas,
        narrow.matches,
        shown,
        reduced.matches ? shown : exact,
      );
      const zoom = shown / 120;
      const current = pos < 0.5 ? 0 : zoom < 0.5 ? 1 : 2;
      if (current !== last) {
        set(current);
        last = current;
      }
      left.style.transform = "translateX(" + -58 * a + "%)";
      right.style.transform = "translateX(" + 18 * a + "%)";
      left.style.opacity = right.style.opacity = 1 - ramp((a - 0.73) / 0.27);
      shade.style.opacity = a * (1 - zoom);
      finalShade.style.opacity = zoom;
      baseShade.style.opacity = 1 - zoom;
    }
    loadShot();
    narrow.addEventListener("change", loadShot);
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", schedule);
      removeEventListener("resize", schedule);
      narrow.removeEventListener("change", loadShot);
      shot.dispose();
    };
  }, []);
  function show(id) {
    toggle(false);
    open(id);
    dialog.current.showModal();
  }

  return (
    <>
      <main>
        <div className={"stage view" + active} ref={stage}>
          <canvas className="shot" aria-hidden="true" />
          <div className="window">
            {["left", "right"].map((c) => (
              <div key={c} className={"scene " + c} />
            ))}
          </div>
          <div className="roomShade" />
          <div className="finalShade" />
          <div className="shade" onClick={() => toggle(false)} />
          <header>
            <Brand />
            <nav>
              <button onClick={() => toggle(!menu)} aria-expanded={menu}>
                Koleksionet <FiChevronDown />
              </button>
              <button onClick={() => show("Puna jonë")}>Puna jonë</button>
              <button onClick={() => show("Si të porositni")}>
                Si të porositni
              </button>
            </nav>
            <button className="contact" onClick={() => show("Na kontaktoni")}>
              Na kontaktoni <FiArrowUpRight />
            </button>
            <button
              className="mobile"
              aria-label="Menyja"
              onClick={() => toggle(!menu)}
            >
              {menu ? <FiX /> : <FiMenu />}
            </button>
            {menu && (
              <aside>
                {items.map((x, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      toggle(false);
                      go(i);
                    }}
                  >
                    {x.name}
                    <FiArrowRight />
                  </button>
                ))}
                {["Puna jonë", "Si të porositni", "Na kontaktoni"].map((x) => (
                  <button key={x} className="mobile" onClick={() => show(x)}>
                    {x}
                  </button>
                ))}
              </aside>
            )}
          </header>
          {items.map((item, i) => (
            <div
              className={"copy caption" + i + (active === i ? " visible" : "")}
              key={i}
              inert={active !== i}
              aria-hidden={active !== i}
            >
              <div className="label">Punuar me dorë</div>
              <h1>
                {item.title}
                <br />
                <i>{item.subtitle}</i>
              </h1>
              <p className="intro">{item.intro}</p>
              <button className="pill" onClick={() => show(i)}>
                {item.cta} <FiArrowRight />
              </button>
            </div>
          ))}
          <div className="bottom">
            <button
              aria-label="Koleksioni i mëparshëm"
              onClick={() => go((active + 2) % 3)}
            >
              <FiArrowLeft />
            </button>
            <button
              aria-label="Koleksioni tjetër"
              onClick={() => go((active + 1) % 3)}
            >
              <FiArrowRight />
            </button>
            <span>0{active + 1}</span>
            <div className="track">
              <div style={{ transform: "translateX(" + active * 100 + "%)" }} />
            </div>
            03
          </div>
          <button className="scroll" onClick={() => go(active + 1)}>
            Zbuloni më shumë <FiArrowDown />
          </button>
        </div>
      </main>
      <section>
        <div className="label">Comfort Home</div>
        <h2>Koleksionet tona</h2>
        <div className="grid">
          {items.map((x, i) => (
            <button key={i} onClick={() => show(i)}>
              <img src={"/" + x.image + ".webp"} alt="" />
              {x.name} <FiArrowUpRight />
            </button>
          ))}
        </div>
      </section>
      <footer>
        <Brand />
        <button onClick={() => show("Si të porositni")}>Si të porositni</button>
        <button onClick={() => show("Na kontaktoni")}>
          Na kontaktoni <FiArrowUpRight />
        </button>
      </footer>
      <button
        className="wa"
        aria-label="Na shkruani në WhatsApp"
        onClick={() => show("WhatsApp")}
      >
        <FaWhatsapp />
      </button>
      <dialog
        ref={dialog}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
        onClose={() => open(null)}
      >
        <article>
          <button
            className="close"
            aria-label="Mbyll"
            onClick={() => dialog.current.close()}
          >
            <FiX />
          </button>
          {panel !== null && <Detail key={panel} id={panel} show={show} />}
        </article>
      </dialog>
    </>
  );
}
function Detail({ id, show }) {
  const x = items[id],
    [choice, pick] = useState(x?.options[0] || "Pyetje e përgjithshme"),
    [notes, edit] = useState("");
  const message =
    "Përshëndetje, Comfort Home! " +
    (choice === "Pyetje e përgjithshme"
      ? "Kam një pyetje."
      : "A mund të më jepni më shumë informacione për " +
        choice.toLowerCase() +
        "?") +
    " " +
    notes;
  return (
    <>
      {x && <img src={"/" + x.image + ".webp"} alt="" />}
      <div className="details">
        <h2>{x?.name || id}</h2>
        {id === "Puna jonë" ? (
          <>
            <p>
              Për një perde, nisim nga drita që hyn në dhomë dhe mënyra si
              dëshironi të bien palat. Për një çarçaf me llastik, matim edhe
              lartësinë e dyshekut që cepat të qëndrojnë në vend.
            </p>
            <p>
              Para se të presim pëlhurën, zgjedhim bashkë me ju ngjyrën,
              materialin dhe detajet e qepjes.
            </p>
            <button className="pill" onClick={() => show("Si të porositni")}>
              Si të porositni <FiArrowRight />
            </button>
          </>
        ) : id === "Si të porositni" ? (
          <>
            <ol>
              <li>Zgjidhni produktin që dëshironi nga koleksionet tona.</li>
              <li>
                Na dërgoni përmasat dhe ngjyrën që preferoni. Nëse keni nevojë,
                ju tregojmë si t’i merrni masat.
              </li>
              <li>
                Para se të fillojmë punën, konfirmojmë bashkë në WhatsApp
                çmimin, detajet dhe afatin e porosisë.
              </li>
            </ol>
            <button className="pill" onClick={() => show("Na kontaktoni")}>
              Na kontaktoni <FiArrowRight />
            </button>
          </>
        ) : (
          <>
            <p>
              {x?.desc ||
                "Na tregoni çfarë dëshironi të porositni ose na pyesni si t’i merrni masat."}
            </p>
            <label>
              Për çfarë interesoheni?
              <select value={choice} onChange={(e) => pick(e.target.value)}>
                {(
                  x?.options || [
                    "Pyetje e përgjithshme",
                    ...items.map((y) => y.name),
                  ]
                ).map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
            </label>
            <label>
              Detajet e porosisë
              <textarea
                value={notes}
                onChange={(e) => edit(e.target.value)}
                placeholder={x?.hint || "Mesazhi juaj…"}
              />
            </label>
            {!phone && (
              <small>
                Numri i dyqanit ende nuk është lidhur. Në këtë version provë,
                WhatsApp do t’ju kërkojë të zgjidhni marrësin.
              </small>
            )}
            <a
              target="_blank"
              rel="noreferrer"
              className="pill"
              href={
                "https://wa.me/" +
                phone +
                "?text=" +
                encodeURIComponent(message)
              }
            >
              <FaWhatsapp /> Vazhdo në WhatsApp
            </a>
          </>
        )}
      </div>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
