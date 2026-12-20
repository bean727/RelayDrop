const $=id=>document.getElementById(id);const set=(id,value)=>{$(id).textContent=value};
const themeKey="relaydrop-theme";
function setTheme(value,persist=true){
  const theme=["classic","charcoal","light","midnight","terminal","aurora","ember","frosted"].includes(value)?value:"classic";
  document.documentElement.dataset.theme=theme;
  const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=({classic:"#0d1525",charcoal:"#1e1f22",light:"#edf4ff",midnight:"#08090b",terminal:"#0b100c",aurora:"#141328",ember:"#1d1412",frosted:"#162238"})[theme];
  for(const option of document.querySelectorAll("[data-theme-choice]")){
    const selected=option.dataset.themeChoice===theme;option.classList.toggle("selected",selected);const input=option.querySelector("input");if(input)input.checked=selected;
  }
  if(persist){try{localStorage.setItem(themeKey,theme);set("themeStatus","Theme saved on this device.")}catch{set("themeStatus","Theme applied for this visit.")}}
  return theme;
}
let savedTheme="classic";try{savedTheme=localStorage.getItem(themeKey)||"classic"}catch{}
setTheme(savedTheme,false);
for(const input of document.querySelectorAll('input[name="theme"]'))input.addEventListener("change",()=>{if(input.checked)setTheme(input.value)});
function openSettings(){
  const dialog=$("settingsDialog");if(!dialog.open){dialog.showModal();$("settingsButton").setAttribute("aria-expanded","true")}
}
function closeSettings(){const dialog=$("settingsDialog");if(dialog.open)dialog.close();$("settingsButton").setAttribute("aria-expanded","false")}
$("settingsButton").onclick=openSettings;$("closeSettings").onclick=closeSettings;
$("settingsDialog").addEventListener("close",()=>$("settingsButton").setAttribute("aria-expanded","false"));
$("settingsDialog").addEventListener("click",e=>{if(e.target===$("settingsDialog"))closeSettings()});

