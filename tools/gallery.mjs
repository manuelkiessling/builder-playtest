import { copyFile, writeFile, readFile } from "node:fs/promises";
import { join } from "node:path";
const labels = {
  side: "Seitliches Licht",
  edge: "Gegenlicht",
  front: "Frontallicht",
  grazing: "Streiflicht",
  machine: "Gesamtaufbau",
  wheel: "Rad und Achse",
  detail: "Anschluss und Material",
  overview: "Bauhof",
  cockpit: "Instrumente und Straßenrand",
  drive: "Fahrt",
  walk: "Zu Fuß",
  woodland: "Waldsaum · 30 m",
  verge: "Baumgruppe · 15 m",
  needles: "Unter den Ästen · 5 m",
};
export async function gallery(folder, report, previous) {
  let before;
  if (previous) {
    before = JSON.parse(await readFile(join(previous, "report.json"), "utf8"));
    if (before.width !== report.width || before.height !== report.height)
      throw new Error("Unterschiedliche Bildgrößen im Vergleich");
  }
  const figure = (key, title) =>
    "<figure><figcaption>" +
    title +
    '</figcaption><a href="' +
    key +
    '.png"><img loading="lazy" src="' +
    key +
    '.png" alt="' +
    title +
    '"></a></figure>';
  const html = [
    `<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Werkfeld · Bildprüfung</title>
 <style>body{background:#121618;color:#ebece9;font:16px/1.5 system-ui;margin:4vw}main{max-width:1800px;margin:auto}figure{margin:0}img{width:100%;margin-top:.7em}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(520px,100%),1fr));gap:18px}h2{border-top:1px solid #434549;padding-top:1em;margin-top:2em}p{max-width:78ch}a,figcaption{color:#f4bd6c}small{color:#a7b3b7}
 button, input{color:inherit;background:#262d32;font:inherit;border:1px solid #536167;border-radius:.3em;padding:.4em .8em;margin:0 .4em .5em 0}
 input{width:min(90%,40em)}button{cursor:pointer} button:hover,button[aria-pressed=true]{color:#121618;background:#f4bd6c}
 details{margin-top:.8em}summary{cursor:pointer}</style>
 <main><small>WERKFELD &nbsp; / &nbsp; WERFT &nbsp; / &nbsp; ${report.width} × ${report.height}</small><h1>Bildprüfung</h1>
 ${before ? "<p>Vergleiche A und B, bevor du die Zuordnung auflöst. Die Reihenfolge wird für jedes Paar neu ausgelost. Die Wahl bleibt lokal. Am Seitenende kannst du alle Beobachtungen als Datei speichern.</p>" : ""}
 <p>Erst das Bild in Originalgröße betrachten. Was verrät die Simulation zuerst? Dann Schatten und Auflage, Maßstab, Materialtrennung, Wiederholungen und Horizont anhand der Fotos prüfen. Pro Ansicht den stärksten Fehler festhalten und die nächste Änderung daran messen.</p>
 <p>Die Panoramen von Poly Haven zeigen andere Orte bei anderem Licht. Sie dienen als Referenz für reale Strukturen. Die <a href="report.json">Messwerte</a> prüfen nur die technische Ausgabe.</p>`,
  ];
  for (const [name, title] of Object.entries(labels)) {
    if (!(name in report.results)) continue;
    const photo = ["drive", "walk", "cockpit"].includes(name)
      ? "rural_asphalt_road"
      : "factory_yard";
    html.push('<h2 id="' + name + '">' + title + "</h2><section>");
    if (before?.results[name]) {
      await copyFile(
        join(previous, name + ".png"),
        join(folder, "before-" + name + ".png"),
      );
      html.push(figure("before-" + name, "Vorher"));
    }
    html.push(figure(name, "Aktueller Spielstand"));
    html.push("</section>");
    if (report.results[photo])
      html.push(
        "<details><summary>Fotoreferenz für die Umgebung</summary>" +
          figure(photo, "Poly Haven · " + photo.replaceAll("_", " ")) +
          "</details>",
      );
  }
  html.push(`</main><script>
 const votes=[]
 for(const pair of document.querySelectorAll("section")){
 if(pair.children.length!==2)continue
 if(Math.random()<.5)pair.prepend(pair.lastElementChild)
 const captions=[...pair.querySelectorAll("figcaption")]
 const record={view:pair.previousElementSibling.textContent,sides:captions.map(c=>c.textContent)}
 votes.push(record)
 const letters=["A","B"]
 captions.forEach((c,i)=>{c.textContent=letters[i];c.parentElement.querySelector("img").alt=record.view+" "+letters[i]})
 const form=document.createElement("div")
 form.innerHTML='<p>Welches Bild wirkt fotografischer?</p><button>A</button><button>B</button><button>Gleichstand</button><button>Auflösen</button><br><input aria-label="Beobachtung" placeholder="Woran erkennst du die Simulation?">'
 pair.after(form)
 const buttons=[...form.querySelectorAll("button")]
 buttons.slice(0,3).forEach((b,i)=>b.onclick=()=>{
 record.vote=b.textContent
 buttons.slice(0,3).forEach(t=>t.setAttribute("aria-pressed",t===b))
 })
 form.querySelector("input").oninput=e=>record.note=e.target.value
 buttons[3].onclick=()=>{
 record.revealedBeforeVote=!record.vote
 captions.forEach((c,i)=>c.textContent=letters[i]+" · "+record.sides[i])
 buttons[3].disabled=true
 }
 }
 if(votes.length){
 const save=document.createElement("button")
 save.textContent="Beobachtungen speichern"
 save.onclick=()=>{
 const link=document.createElement("a")
 link.href=URL.createObjectURL(new Blob([JSON.stringify(votes,null,2)],{type:"application/json"}))
 link.download="werkfeld-vergleich.json";link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 }
 document.querySelector("main").append(save)
 }
 </script></html>`);
  await writeFile(join(folder, "index.html"), html.join("\n"));
}
