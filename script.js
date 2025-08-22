// Goldy Temple Run v1 — HTML5 Canvas
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
function resize(){ canvas.width = innerWidth; canvas.height = innerHeight; }
addEventListener('resize', resize); resize();

// Game state
let state = 'menu'; // 'menu' | 'play' | 'gameover'
let score = 0, best = +localStorage.getItem('goldyTempleBest')||0;
let speed = 6; // world speed
let laneX = 1; // 0..2
let lanes = [0.25, 0.5, 0.75]; // percents across width
let yGround = 0; // will compute
let jumpV = 0, gravity = 0.9, sliding = false, slideT = 0;
let lives = 3;
let spawnTimer = 0;
let relicTimer = 0;
let t = 0;
const obstacles = []; // {x,y,w,h,type}
const relics = [];    // {x,y,size}
const particles = [];

// Input
addEventListener('keydown', (e)=>{
  if(state==='menu' && (e.key==='Enter' || e.key===' ')) startGame();
  if(state!=='play') return;
  if(['ArrowLeft','a','A'].includes(e.key)) laneX = Math.max(0, laneX-1);
  if(['ArrowRight','d','D'].includes(e.key)) laneX = Math.min(2, laneX+1);
  if(['ArrowUp','w','W'].includes(e.key)) jump();
  if(['ArrowDown','s','S'].includes(e.key)) slide();
});
document.getElementById('startBtn').onclick = startGame;
document.getElementById('restartBtn').onclick = startGame;

function startGame(){
  state='play'; score=0; speed=6; laneX=1; jumpV=0; sliding=false; slideT=0; lives=3;
  obstacles.length=0; relics.length=0; particles.length=0; spawnTimer=0; relicTimer=0; t=0;
  document.getElementById('title').classList.add('hidden');
  document.getElementById('gameover').classList.add('hidden');
}

function gameOver(){
  state='gameover';
  best = Math.max(best, Math.floor(score));
  localStorage.setItem('goldyTempleBest', best);
  document.getElementById('finalScore').textContent = Math.floor(score);
  document.getElementById('bestScore').textContent = best;
  document.getElementById('gameover').classList.remove('hidden');
}

function onGround(py){ return py >= yGround; }
function jump(){
  if(onGround(playerY)){ jumpV = -16; }
}
function slide(){
  if(!sliding && onGround(playerY)){ sliding = true; slideT = 0.5; }
}

let playerY = 0;

function spawnObstacle(){
  const type = Math.random();
  const lane = Math.floor(Math.random()*3);
  const x = canvas.width + 40;
  const w = 80, h = type<0.33 ? 70 : type<0.66 ? 110 : 60;
  const y = canvas.height*0.72 - h; // ground-level obstacle
  obstacles.push({x, y, w, h, lane, type});
}
function spawnRelic(){
  const lane = Math.floor(Math.random()*3);
  const x = canvas.width + 40;
  const size = 28;
  const y = canvas.height*0.72 - 130 - Math.random()*80; // floating
  relics.push({x,y,size,lane});
}

function pulse(x,y,color){
  for(let i=0;i<10;i++){
    particles.push({x,y, vx:(Math.random()-0.5)*3, vy:(Math.random()-1)*3, life:0.8, color});
  }
}

function update(dt){
  yGround = canvas.height*0.72;
  // jump physics
  jumpV += gravity;
  playerY += jumpV;
  if(playerY > yGround){ playerY = yGround; jumpV = 0; }
  if(sliding){ slideT -= dt; if(slideT<=0){ sliding=false; } }

  // spawn
  spawnTimer -= dt;
  if(spawnTimer<=0){
    spawnObstacle();
    spawnTimer = 0.9 + Math.max(0, 1.4 - speed*0.08)*Math.random();
  }
  relicTimer -= dt;
  if(relicTimer<=0){
    spawnRelic();
    relicTimer = 1.5 + Math.random()*1.2;
  }

  // move world
  const worldMove = speed * 200 * dt;
  for(const o of obstacles){ o.x -= worldMove; }
  for(const r of relics){ r.x -= worldMove; }
  // clean
  while(obstacles.length && obstacles[0].x < -200) obstacles.shift();
  while(relics.length && relics[0].x < -200) relics.shift();

  // collisions
  const px = canvas.width * lanes[laneX]; const pw = 50;
  const ph = sliding ? 40 : 80;
  const py = playerY - ph;
  for(let i=obstacles.length-1;i>=0;i--){
    const o = obstacles[i];
    const ox = lanes[o.lane]*canvas.width;
    const ow = o.w, oh = o.h;
    const oy = canvas.height*0.72 - oh;
    if(Math.abs(ox - px) < (ow/2 + pw/2) && !(py+ph < oy || py > oy+oh)){
      obstacles.splice(i,1);
      lives--;
      pulse(px, py+ph/2, 'rgba(255,60,60,0.9)');
      if(lives<=0){ gameOver(); }
    }
  }
  for(let i=relics.length-1;i>=0;i--){
    const r = relics[i];
    const rx = lanes[r.lane]*canvas.width;
    if(Math.abs(rx - px) < (r.size/2 + pw/2) && py < r.y+r.size && py+ph > r.y){
      relics.splice(i,1);
      score += 1;
      pulse(px, py+ph/2, 'rgba(255,220,60,0.9)');
    }
  }

  // score & difficulty
  score += dt*0.5; // distance points
  speed += dt*0.05;

  // particles
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i]; p.x+=p.vx; p.y+=p.vy; p.life-=dt;
    if(p.life<=0) particles.splice(i,1);
  }
}

function draw(){
  const w=canvas.width, h=canvas.height;
  ctx.clearRect(0,0,w,h);

  // Neon temple vibes
  const grad = ctx.createLinearGradient(0, h*0.5, 0, h);
  grad.addColorStop(0, 'rgba(0,255,200,0.06)');
  grad.addColorStop(1, 'rgba(0,0,0,0.0)');
  ctx.fillStyle=grad; ctx.fillRect(0,0,w,h);

  // columns
  for(let i=0;i<6;i++){
    const x = (i/5)*w;
    ctx.fillStyle = 'rgba(0,200,255,0.07)';
    ctx.fillRect(x-8, 0, 4, h);
    ctx.fillStyle = 'rgba(255,80,180,0.05)';
    ctx.fillRect(x-2, 0, 2, h);
  }

  // floor grid
  ctx.strokeStyle='rgba(100,200,255,0.15)'; ctx.lineWidth=1;
  for(let i=0;i<18;i++){
    const y = h*0.72 + i*i*4;
    ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(w,y); ctx.stroke();
  }
  ctx.strokeStyle='rgba(255,80,180,0.12)';
  for(let i=0;i<8;i++){
    const x = (i/7)*w; ctx.beginPath(); ctx.moveTo(x,h*0.5); ctx.lineTo(x,h); ctx.stroke();
  }

  // player
  const px = canvas.width * lanes[laneX];
  const pw = 50;
  const ph = sliding ? 40 : 80;
  const py = playerY - ph;
  const hue = (performance.now()*0.05)%360;
  ctx.fillStyle = `hsl(${hue},90%,60%)`;
  ctx.fillRect(px-pw/2, py, pw, ph);
  ctx.fillStyle='rgba(255,255,255,0.9)';
  ctx.fillRect(px-pw/2, py+ph*0.2, pw, 3);

  // obstacles
  for(const o of obstacles){
    const ox = lanes[o.lane]*w;
    const oh = o.h, ow = o.w;
    const oy = h*0.72 - oh;
    ctx.fillStyle = o.type<0.33 ? '#ff6b6b' : o.type<0.66 ? '#ffd166' : '#7b6cff';
    ctx.fillRect(ox-ow/2, oy, ow, oh);
  }
  // relics
  for(const r of relics){
    const rx = lanes[r.lane]*w;
    ctx.beginPath(); ctx.arc(rx, r.y, r.size/2, 0, Math.PI*2);
    ctx.fillStyle='rgba(255,230,90,0.9)'; ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,0.8)'; ctx.lineWidth=2; ctx.stroke();
  }
  // particles
  for(const p of particles){
    ctx.fillStyle=p.color; ctx.fillRect(p.x, p.y, 3, 3);
  }

  // HUD
  ctx.fillStyle='rgba(0,0,0,0.4)'; ctx.fillRect(10,10,230,76);
  ctx.fillStyle='#dff4ff'; ctx.font='16px Arial';
  ctx.fillText('Score: '+Math.floor(score), 20, 34);
  ctx.fillText('Best:  '+Math.floor(Math.max(best, score)), 20, 56);
  ctx.fillText('Lives: '+('❤️'.repeat(lives)), 20, 78);

  // credit
  ctx.font = '16px Arial';
  const gp = 'GoldyPorter';
  const width = ctx.measureText(gp).width;
  ctx.fillStyle = `hsl(${(performance.now()*0.06)%360}, 90%, 65%)`;
  ctx.fillText(gp, w - width - 16, h - 16);
}

let last = performance.now();
function loop(now){
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now-last)/1000); last = now;
  if(state==='menu'){ draw(canvas.height*0.72); return; }
  if(state==='play'){ update(dt); draw(); }
  if(state==='gameover'){ draw(); }
}
requestAnimationFrame(loop);
