// Each exposure is a complete drawing. The dealer and the cards share the
// same monotonic clock, including when a frame arrives late in a hidden tab.
(() => {
  'use strict';
  const art = window.PortraitFrames, cols = window.CelCols;
  const loops = [
    ['rest','ear','rest','window','smile'],
    ['mild','smile','mild','doze','hiccup'],
    ['deep','hiccup','deep','doze','smile']
  ];
  const span = frames => frames[frames.length-1][0];
  const cycles = loops.map((names,stage) => {
    const frames = [];
    let offset = 0;
    for (const name of names) {
      const clip = art[name+stage];
      for (const [end,id] of clip) frames.push([offset+end,id]);
      offset += span(clip);
    }
    return frames;
  });

  // Compile the cue only when a new table view arrives. Release times
  // anchor each throw so repeated deals never drift apart from the flight.
  function sequence(cue,stage) {
    const actions = [];
    const add = (name,start) => {
      if (!Number.isFinite(start)) return;
      const frames = art[name+stage];
      if (!frames) return;
      actions.push({name,start,end:start+span(frames),frames});
    };
    add('bottle',cue.bottle);
    if (stage===2 && Number.isFinite(cue.bottle)) add('second',cue.bottle+span(art.bottle2));
    add('glass',cue.drink);
    add('shuffle',cue.shuffle);
    add('reveal',cue.reveal);

    const throws = cue.throws || [];
    const wind = span(art.wind0), prep = span(art.prepare0);
    const adjacent = (a,b) => a && b && Math.abs(b.start-a.start-wind-span(art.repeat0)) < 1;
    for (let i=0;i<throws.length;i++) {
      const e = throws[i], grip = e.start-wind;
      const opening = i===0 && Math.abs(grip-cue.shuffle-span(art.shuffle0)) < 1;
      if (!opening && !adjacent(throws[i-1],e)) add('prepare',grip-prep);
      add('wind',grip);
      add(adjacent(e,throws[i+1]) ? 'repeat' : 'return',e.start);
    }
    if (cue.result) add(cue.result,cue.resultAt);
    return actions.sort((a,b)=>a.start-b.start);
  }

  function frameAt(frames,elapsed) {
    for (const [end,id] of frames) if (elapsed < end) return id;
    return frames[frames.length-1][1];
  }
  let previous, actions=[];
  const empty = Object.freeze({});
  function paint(c,img,now,cue,still,left=0) {
    cue ||= empty;
    const stage = cue.stage===2 ? 2 : cue.stage===1 ? 1 : 0;
    if (previous !== cue) {
      actions = sequence(cue,stage);
      previous = cue;
    }
    const cycle = cycles[stage];
    let idleSince = cue.at ?? 0, active;
    if (!still) {
      for (const clip of actions) {
        if (clip.start > now) break;
        if (now < clip.end) active = clip;
        else idleSince = Math.max(idleSince,clip.end);
      }
    }
    const draw = id => c.drawImage(img,(id%cols)*144,Math.floor(id/cols)*136,144,136,left-8,0,144,136);
    c.imageSmoothingEnabled = false;
    // A voiced take supplies complete replacement poses for its time span.
    // Its grip, eyelids and body share the same exposure times as the action.
    let take, speechTime;
    if(!still && cue.voices){
      for(const [at,line] of cue.voices){
        const track=window.VoiceFrames[line+stage];
        // A subsequent reveal or deal owns the pose, even if a previous
        // recording still has a few syllables left.
        const nextAction = active && active.start>at &&
          !(line==='start' && active.name==='wind') &&
          !(line==='hit' && ['wind','return'].includes(active.name)) &&
          !(line==='bottle2' && active.name==='second');
        if(track && !nextAction && now>=at && now-at<span(track)){
          take=track;speechTime=now-at;
        }
      }
    }
    const glass = art[cue.used ? 'bar1' : 'bar0'][0][1];
    if (active?.name==='bottle') draw(glass);
    if (take) draw(frameAt(take,speechTime));
    else if (active) draw(frameAt(active.frames,now-active.start));
    else draw(frameAt(cycle,still ? 0 : Math.max(0,now-idleSince)%span(cycle)));
    if (active?.name!=='glass' && active?.name!=='bottle') draw(glass);
  }
  window.SnowLeopard = Object.freeze({paint,release:[53,112]});
})();
