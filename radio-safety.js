(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.DVSRadioSafety=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  function isLive(entry,liveVideoIds){
    const status=String(entry.liveStatus||"").toLowerCase();
    return entry.isLive===true||entry.wasLive===true||
      ["is_live","is_upcoming","was_live","live","upcoming"].includes(status)||
      liveVideoIds.has(String(entry.youtubeVideoId||""));
  }
  function isDemo(entry,control,song){
    return song?.isDemo===true||String(song?.sourceType||"").toLowerCase()==="demo"||control.isDemo===true||String(control.trackType||"").toLowerCase()==="demo"||
      String(entry.trackType||"").toLowerCase()==="demo"||
      String(entry.approvalStatus||"").toLowerCase()==="demo";
  }
  function filterPlayableEntries({songs=[],entries=[],controls={},liveVideoIds=[]}={}){
    const byId=new Map(songs.map(song=>[song.id,song]));
    const liveSet=liveVideoIds instanceof Set?liveVideoIds:new Set(liveVideoIds||[]);
    const trusted=(entries||[]).filter(entry=>{
      const control=controls.tracks?.[entry.songId]||{};
      const song=byId.get(entry.songId);
      const demo=isDemo(entry,control,song);
      const demoAllowed=controls.allowDemos===true;
      const official=entry.source==="official-artist-channel-releases"&&
        entry.approvalStatus==="official-release"&&entry.approved===true&&entry.contentVerified===true;
      const selected=entry.source==="artist-confirmed-channel-upload"&&
        entry.approvalStatus==="artist-selected"&&entry.approved===true&&entry.contentVerified===true;
      const duration=Number(entry.durationSeconds);
      const durationOK=duration>60&&duration<480;
      const videoId=String(entry.youtubeVideoId||"").trim();
      const held=control.hold===true||entry.hold===true;
      const hidden=control.hidden===true;
      return !!song&&control.enabled===true&&!held&&!hidden&&
        (demoAllowed||!demo)&&entry.enabled===true&&(official||selected)&&
        durationOK&&!!videoId&&!isLive(entry,liveSet);
    }).sort((a,b)=>(a.source==="artist-confirmed-channel-upload"?0:1)-(b.source==="artist-confirmed-channel-upload"?0:1));
    const unique=[],seen=new Set();
    for(const entry of trusted){if(seen.has(entry.songId))continue;seen.add(entry.songId);unique.push(entry);}
    return unique;
  }
  return {filterPlayableEntries,isDemo,isLive};
});
