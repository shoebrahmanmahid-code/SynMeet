import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Home, Users, MessageCircle, Play, Bell, Search, Plus, Image as ImageIcon, ThumbsUp, Copy,
  Video, Menu, Settings, Compass, Heart, Bookmark, Clock, MoreHorizontal,
  UserRound, X, Send, Share2, Trash2, Edit3, Save, Camera, Sun, Moon,
  LogOut, Smile, Check, Paperclip, ShieldCheck, UserPlus, MessageSquare,
  UsersRound, Lock, Globe, ChevronDown, BadgeCheck, Download, Languages, Crown, BarChart3,
  Rocket, Sparkles, XCircle, UserCheck, SendHorizontal, Eye, WifiOff, Zap, ShieldAlert, ShieldCheck as ShieldCheckIcon, UserCog, Ban, Flag, ArrowLeft, Unlock, Volume2, VolumeX, Phone, PhoneOff, Mic, MicOff
} from "lucide-react";
import { supabase } from "./lib/supabase";
import synmeetMark from "./assets/synmeet-light-logo.webp";
import synmeetLogo from "./assets/synmeet-light-logo.webp";
import synmeetDarkLogo from "./assets/synmeet-dark-logo.webp";
const NAV = [
  ["Home", Home], ["Friends", Users], ["Messages", MessageCircle],
  ["Reels", Play], ["Notifications", Bell], ["Explore", Compass],
  ["Groups", UsersRound], ["Saved", Bookmark], ["Memories", Clock], ["Settings", Settings]
];
const REACTIONS = ["like", "love", "wow", "haha", "sad"];
// Broad Unicode emoji inventory, rendered in a scrollable picker.
const ALL_CHAT_EMOJIS = (() => {
  const out=[]; const pict=/\p{Extended_Pictographic}/u;
  for(let cp=0x2300;cp<=0x27ff;cp++){const ch=String.fromCodePoint(cp);if(pict.test(ch))out.push(ch+"\uFE0F");}
  for(let cp=0x1f000;cp<=0x1faff;cp++){const ch=String.fromCodePoint(cp);if(pict.test(ch))out.push(ch);}
  for(let cp=0x1f1e6;cp<=0x1f1ff;cp++)for(let cp2=0x1f1e6;cp2<=0x1f1ff;cp2++)out.push(String.fromCodePoint(cp,cp2));
  const modifierBases=out.filter(e=>{const cp=e.codePointAt(0);return (cp>=0x1f44a&&cp<=0x1f450)||(cp>=0x1f466&&cp<=0x1f487)||(cp>=0x1f590&&cp<=0x1f596)||(cp>=0x1f645&&cp<=0x1f64f)||(cp>=0x1f6a3&&cp<=0x1f6b6)||(cp>=0x1f90c&&cp<=0x1f93a)||(cp>=0x1f9b5&&cp<=0x1f9bb)||(cp>=0x1f9cd&&cp<=0x1f9dd);});
  for(const base of modifierBases)for(let tone=0x1f3fb;tone<=0x1f3ff;tone++)out.push(base+String.fromCodePoint(tone));
  out.push("👨‍👩‍👧‍👦","👨‍👩‍👦","👩‍👩‍👧","👨‍👨‍👦","🧑‍🤝‍🧑","👩‍❤️‍👨","👨‍❤️‍👨","👩‍❤️‍👩","🏳️‍🌈","🏳️‍⚧️");
  return [...new Set(out)];
})();
const EMOJI_CATEGORIES = (() => {
  const first = e => e.codePointAt(0) || 0;
  const ranges = (emoji, ranges) => emoji.filter(e => { const cp=first(e); return ranges.some(([a,b])=>cp>=a&&cp<=b); });
  const used = new Set();
  const take = (name, items) => { const clean=[...new Set(items)].filter(e=>!used.has(e)); clean.forEach(e=>used.add(e)); return {name,items:clean}; };
  const people = ranges(ALL_CHAT_EMOJIS,[[0x1f600,0x1f64f],[0x1f466,0x1f487],[0x1f90c,0x1f93a],[0x1f9b0,0x1f9b3],[0x1f9d1,0x1f9dd]]);
  const food = ranges(ALL_CHAT_EMOJIS,[[0x1f32d,0x1f37f],[0x1f950,0x1f96f],[0x1f9c0,0x1f9cb],[0x1fad0,0x1fad9]]);
  const plants = ranges(ALL_CHAT_EMOJIS,[[0x1f330,0x1f343],[0x1f490,0x1f4a9],[0x1fabb,0x1fabc]]);
  const animals = ranges(ALL_CHAT_EMOJIS,[[0x1f400,0x1f43f],[0x1f980,0x1f9ae],[0x1fab0,0x1faba]]);
  const travel = ranges(ALL_CHAT_EMOJIS,[[0x1f680,0x1f6ff],[0x1f3d0,0x1f3f0],[0x1f5fb,0x1f5ff]]);
  const activities = ranges(ALL_CHAT_EMOJIS,[[0x1f3a0,0x1f3cf],[0x1f3f0,0x1f3ff],[0x1f947,0x1f94f]]);
  const objects = ranges(ALL_CHAT_EMOJIS,[[0x1f4a0,0x1f5fa],[0x1f9e0,0x1f9ff],[0x1fa70,0x1faff]]);
  const symbols = ranges(ALL_CHAT_EMOJIS,[[0x2300,0x27ff],[0x1f170,0x1f251]]);
  const flags = ranges(ALL_CHAT_EMOJIS,[[0x1f1e6,0x1f1ff]]);
  return [take('Faces & people',people),take('Food & drink',food),take('Nature',plants),take('Animals',animals),take('Travel & places',travel),take('Activities',activities),take('Objects',objects),take('Symbols',symbols),take('Flags',flags),take('More emojis',ALL_CHAT_EMOJIS)];
})();
const REACTION_ICON = {like:"👍",love:"❤️",care:"🥰",haha:"😂",wow:"😮",sad:"😢",angry:"😡"};
const CAPTION_FONT_FAMILIES = {
  default: 'Arial, Helvetica, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  rounded: '"Trebuchet MS", Arial, sans-serif',
  mono: '"Courier New", monospace',
  elegant: '"Palatino Linotype", Palatino, serif',
  modern: 'Verdana, Geneva, sans-serif',
  bold: 'Impact, "Arial Black", sans-serif',
  handwritten: '"Comic Sans MS", "Segoe Print", cursive'
};
const fmt = d => {
  if(!d) return "";
  const date=new Date(d), now=new Date(), diff=Math.max(0,now-date), mins=Math.floor(diff/60000);
  const time=date.toLocaleTimeString([], {hour:"numeric",minute:"2-digit"});
  const sameDay=date.toDateString()===now.toDateString();
  const yesterday=new Date(now);yesterday.setDate(now.getDate()-1);
  if(diff<60000)return "Just now";
  if(mins<60)return `${mins} min ago`;
  if(sameDay)return `Today at ${time}`;
  if(date.toDateString()===yesterday.toDateString())return `Yesterday at ${time}`;
  return date.toLocaleDateString([], {month:"short",day:"numeric",year:date.getFullYear()===now.getFullYear()?undefined:"numeric"})+` at ${time}`;
};
const initials = n => (n || "SynMeet").trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase();

function Avatar({src,name,size=42,verified=false}) {
  return <div className="avatar" style={{width:size,height:size,minWidth:size,position:"relative"}}>
    {src ? <img src={src} alt=""/> : <span>{initials(name)}</span>}
  </div>;
}
function AuthModal({mode,setMode,onClose,onSubmit,busy,error,message,name,setName,email,setEmail,password,setPassword,dark=false,locked=false,onBack}) {
  return <div className="overlay auth-required-overlay" onMouseDown={e=>!locked&&e.target===e.currentTarget&&onClose()}><section className="auth-modal">
    {!locked&&<button className="modal-x" onClick={onClose}><X/></button>}<div className="auth-hero"><picture className="synmeet-theme-logo"><img src={dark?synmeetDarkLogo:synmeetLogo} alt="SynMeet logo"/></picture><span>Connect with SynMeet</span><small>Meet people. Share moments. Stay connected.</small></div>
    <h2>{mode==="signup"?"Create your SynMeet account":"Welcome back"}</h2><p className="muted">{mode==="signup"?"Join your community.":"Sign in to continue."}</p>
    <form onSubmit={onSubmit}>{mode==="signup"&&<label>Full name<input value={name} onChange={e=>setName(e.target.value)} required maxLength={60}/></label>}
      <label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email"/></label>
      <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={6} autoComplete={mode==="signup"?"new-password":"current-password"}/></label>
      {error&&<p className="error">{error}</p>}{message&&<p className="success">{message}</p>}
      <button className="primary wide" disabled={busy}>{busy?"Please wait…":mode==="signup"?"Create account":"Sign in"}</button></form>
    <p className="auth-switch">{mode==="signup"?"Already registered?":"New to SynMeet?"} <button onClick={()=>setMode(mode==="signup"?"login":"signup")}>{mode==="signup"?"Sign in":"Create account"}</button></p>
    {onBack&&<button type="button" className="secondary auth-back-button" onClick={onBack}>← Back</button>}
  </section></div>;
}


function ReelScreen({reel,userId,actorName,onOpenProfile,onError,onDelete,onShare,onNotify,onAddToStory,saved=false,onSave,offlineModeEnabled=false,isOnline=true}) {
  const [reelVideoSrc,setReelVideoSrc]=useState(reel.video_url);
  const videoRef=useRef(null);
  const [tapToPlay,setTapToPlay]=useState(false),[muted,setMuted]=useState(false),[liked,setLiked]=useState(false),[likeCount,setLikeCount]=useState(reel.like_count||0),[viewCount,setViewCount]=useState(reel.view_count||0),[commentOpen,setCommentOpen]=useState(false),[comments,setComments]=useState([]),[commentText,setCommentText]=useState("");
  useEffect(()=>{let active=true;let objectUrl=null;const loadCached=async()=>{if(!offlineModeEnabled||!reel.video_url||!window.caches)return;try{const cache=await caches.open("synmeet-offline-reels-v1");const response=await cache.match(reel.video_url);if(response){const blob=await response.blob();objectUrl=URL.createObjectURL(blob);if(active)setReelVideoSrc(objectUrl);}}catch(err){console.warn("Offline Reel cache:",err);}};loadCached();return()=>{active=false;if(objectUrl)URL.revokeObjectURL(objectUrl);};},[reel.id,reel.video_url,offlineModeEnabled]);
  useEffect(()=>{if(!userId||!isOnline)return;Promise.all([supabase.from("reel_likes").select("id",{count:"exact",head:true}).eq("reel_id",reel.id),supabase.from("reel_likes").select("id").eq("reel_id",reel.id).eq("user_id",userId).maybeSingle()]).then(([countRes,mineRes])=>{if(!countRes.error)setLikeCount(countRes.count||0);if(!mineRes.error)setLiked(!!mineRes.data);});},[reel.id,userId]);
  useEffect(()=>{const video=videoRef.current;if(!video)return;let counted=false;const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting&&entry.intersectionRatio>=0.65){video.muted=muted;video.play().then(()=>setTapToPlay(false)).catch(()=>setTapToPlay(true));if(offlineModeEnabled&&isOnline&&window.caches){caches.open("synmeet-offline-reels-v1").then(async cache=>{if(!await cache.match(reel.video_url)){const response=await fetch(reel.video_url,{mode:"cors"});if(response.ok)await cache.put(reel.video_url,response.clone());}}).catch(err=>console.warn("Could not cache Reel:",err));}if(!counted&&userId&&reel.user_id!==userId&&isOnline){counted=true;supabase.from("reel_views").upsert({reel_id:reel.id,user_id:userId},{onConflict:"reel_id,user_id",ignoreDuplicates:true}).select("id").then(({data,error})=>{if(error)onError?.(error.message);else if(data?.length)setViewCount(n=>n+1);});}}else video.pause();}),{threshold:[0.2,0.65,0.9]});observer.observe(video);return()=>{observer.disconnect();video.pause();};},[reel.id,userId,muted,offlineModeEnabled,isOnline]);
  const toggleMute=e=>{e.stopPropagation();const next=!muted;setMuted(next);if(videoRef.current)videoRef.current.muted=next;};
  const toggleLike=async()=>{if(!userId){onError?.("Sign in to like a Reel.");return;}if(liked){const {error}=await supabase.from("reel_likes").delete().eq("reel_id",reel.id).eq("user_id",userId);if(error){onError?.(error.message);return;}setLiked(false);setLikeCount(n=>Math.max(0,n-1));}else{const {error}=await supabase.from("reel_likes").insert({reel_id:reel.id,user_id:userId});if(error){onError?.(error.message);return;}setLiked(true);setLikeCount(n=>n+1);if(reel.user_id!==userId)onNotify?.(reel.user_id,"liked_reel",`${actorName||"Someone"} liked your Reel.`,reel.id);}};
  const loadComments=async()=>{setCommentOpen(v=>!v);if(!commentOpen){const {data,error}=await supabase.from("reel_comments").select("id,user_id,content,created_at").eq("reel_id",reel.id).order("created_at");if(error)onError?.(error.message);else setComments(data||[]);}};
  const sendComment=async e=>{e.preventDefault();if(!userId||!commentText.trim())return;const {data,error}=await supabase.from("reel_comments").insert({reel_id:reel.id,user_id:userId,content:commentText.trim()}).select().single();if(error)onError?.(error.message);else{setComments(v=>[...v,data]);setCommentText("");if(reel.user_id!==userId)onNotify?.(reel.user_id,"commented_reel",`${actorName||"Someone"} commented on your Reel.`,reel.id);}};
  const share=()=>onShare?.("reel",reel);
  return <article className="reel-screen" style={{position:"relative"}}><video ref={videoRef} src={reelVideoSrc} loop playsInline controls={false} muted={muted} onClick={e=>{const v=e.currentTarget;if(v.paused)v.play().then(()=>setTapToPlay(false)).catch(()=>setTapToPlay(true));else v.pause();}}/><button type="button" className="reel-volume-toggle" onClick={toggleMute} aria-label={muted?"Turn sound on":"Turn sound off"} title={muted?"Sound off · Turn on":"Sound on · Turn off"}>{muted?<VolumeX size={22}/>:<Volume2 size={22}/>}</button><div className="reel-overlay"><button className="reel-author" onClick={()=>onOpenProfile(reel.user_id)}><Avatar src={reel.author?.avatar_url} name={reel.author?.full_name}/><b>{reel.author?.full_name||"SynMeet member"} {reel.author?.is_verified&&<BadgeCheck className="verified-badge"/>}</b></button>{reel.caption&&<p>{reel.caption}</p>}<span>{viewCount} views · {tapToPlay?"Tap video to play with sound":"Sound on"}</span></div><div className="reel-actions"><button className={liked?"liked":""} onClick={toggleLike} disabled={!isOnline}><Heart fill={liked?"currentColor":"none"}/><small>{likeCount}</small></button><button onClick={loadComments} disabled={!isOnline}><MessageCircle/><small>Comment</small></button><button onClick={share} disabled={!isOnline}><Share2/><small>Share</small></button><button onClick={()=>onAddToStory?.(reel)}><Plus/><small>Story</small></button><button className={saved?"liked":""} onClick={()=>onSave?.(reel.id)}><Bookmark/><small>{saved?"Saved":"Save"}</small></button>{reel.user_id===userId&&<button className="reel-delete-action" onClick={()=>onDelete?.(reel.id)} title="Delete your Reel"><Trash2/><small>Delete</small></button>}</div>{commentOpen&&<section className="reel-comments-panel"><header><b>Comments</b><button onClick={()=>setCommentOpen(false)}><X/></button></header><div className="reel-comments-list">{comments.map(c=><p key={c.id}><b>{c.user_id===userId?"You":"Member"}</b> {c.content}</p>)}{!comments.length&&<small>No comments yet.</small>}</div><form onSubmit={sendComment}><input value={commentText} onChange={e=>setCommentText(e.target.value)} placeholder="Write a comment…"/><button disabled={!commentText.trim()}><Send/></button></form></section>}</article>;
}

function PostFeedVideo({src,onOpen}) {
  const videoRef=useRef(null);
  const [playing,setPlaying]=useState(false);
  const [ratio,setRatio]=useState("4 / 3");
  const playInFeed=e=>{
    e.stopPropagation();
    const video=videoRef.current;
    if(!video)return;
    if(video.paused){video.muted=false;video.volume=1;video.play().then(()=>setPlaying(true)).catch(()=>setPlaying(false));}
    else{video.pause();setPlaying(false);}
  };
  return <div className="post-feed-video-wrap"
    onClick={onOpen}
    role="button" tabIndex={0}
    onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onOpen?.();}}}
    aria-label="Open this video in Reels"
    style={{position:"relative",display:"block",width:"100%",maxWidth:"100%",minWidth:0,padding:0,border:0,background:"#000",overflow:"hidden",borderRadius:0,cursor:"pointer",aspectRatio:ratio}}>
    <video ref={videoRef} src={src} playsInline preload="metadata" controls={false} muted={false}
      onLoadedMetadata={e=>{const v=e.currentTarget;if(v.videoWidth&&v.videoHeight){const r=v.videoWidth/v.videoHeight;setRatio(r<0.9?"4 / 3":`${v.videoWidth} / ${v.videoHeight}`);}}}
      onEnded={()=>setPlaying(false)}
      style={{position:"absolute",inset:0,display:"block",width:"100%",height:"100%",maxWidth:"100%",objectFit:"contain",background:"#000",pointerEvents:"none"}} />
    <button type="button" onClick={playInFeed} aria-label={playing?"Pause video in Home":"Play video in Home"}
      style={{position:"absolute",left:"50%",top:"50%",transform:"translate(-50%,-50%)",width:68,height:68,border:0,borderRadius:"50%",background:"rgba(0,0,0,.72)",color:"#fff",display:"grid",placeItems:"center",fontSize:30,boxShadow:"0 2px 14px rgba(0,0,0,.28)",cursor:"pointer",opacity:playing?0.45:1}}>
      {playing?"Ⅱ":"▶"}
    </button>
  </div>;
}

function PostVideoReelScreen({post,context}) {
  const {user,react,reactions,postStats,comments,comment,deletePost,savePost,sharePost,addPostToStory,savedIds,openUserProfile}=context;
  const videoRef=useRef(null);
  const [muted,setMuted]=useState(false),[commentOpen,setCommentOpen]=useState(false),[commentText,setCommentText]=useState("");
  const list=comments[post.id]||[],liked=!!reactions[post.id],isSaved=savedIds.includes(post.id);
  useEffect(()=>{
    const video=videoRef.current;if(!video)return;
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting&&entry.intersectionRatio>=0.6){video.muted=muted;video.play().catch(()=>{});}
      else video.pause();
    }),{threshold:[0.2,0.6,0.9]});
    observer.observe(video);return()=>{observer.disconnect();video.pause();};
  },[post?.id,post?.video_url,muted]);
  const submitComment=async e=>{e.preventDefault();if(!commentText.trim())return;await comment(post.id,commentText.trim());setCommentText("");};
  return <article data-reel-id={`post-${post.id}`} className="reel-screen post-video-reel-screen" style={{position:"relative",width:"100%",maxWidth:"100%",minWidth:0,minHeight:"min(78vh,760px)",margin:"0 auto 16px",background:"#000",overflow:"hidden",scrollSnapAlign:"start"}}>
    <video ref={videoRef} src={post.video_url} autoPlay loop playsInline controls={false} muted={muted}
      style={{display:"block",width:"100%",height:"min(78vh,760px)",minHeight:"min(78vh,760px)",maxHeight:760,objectFit:"contain",background:"#000"}}
      onClick={e=>{const v=e.currentTarget;if(v.paused){v.muted=false;v.volume=1;setMuted(false);v.play().catch(()=>{});}else v.pause();}} />
    <button type="button" className="reel-volume-toggle" onClick={e=>{e.stopPropagation();const video=videoRef.current;if(!video)return;const nextMuted=!video.muted;video.muted=nextMuted;video.volume=1;setMuted(nextMuted);if(!nextMuted)video.play().catch(()=>{});}} aria-label={muted?"Turn sound on":"Mute video"}>{muted?<VolumeX size={22}/>:<Volume2 size={22}/>}</button>
    <div className="reel-overlay"><button className="reel-author" onClick={()=>openUserProfile(post.user_id)}><Avatar src={post.author?.avatar_url} name={post.author?.full_name}/><b>{post.author?.full_name||"SynMeet member"} {post.author?.is_verified&&<BadgeCheck className="verified-badge"/>}</b></button>{post.content&&<p>{post.content}</p>}</div>
    <div className="reel-actions">
      <button className={liked?"liked":""} onClick={()=>react(post.id,"like")}><Heart fill={liked?"currentColor":"none"}/><small>{postStats[post.id]?.likes||0}</small></button>
      <button onClick={()=>setCommentOpen(v=>!v)}><MessageCircle/><small>Comment</small></button>
      <button onClick={()=>sharePost(post)}><Share2/><small>Share</small></button>
      <button onClick={()=>addPostToStory(post)}><Plus/><small>Story</small></button>
      <button className={isSaved?"liked":""} onClick={()=>savePost(post.id)}><Bookmark/><small>{isSaved?"Saved":"Save"}</small></button>
      {post.user_id===user?.id&&<button onClick={()=>deletePost(post.id)}><Trash2/><small>Delete</small></button>}
    </div>
    {commentOpen&&<section className="reel-comments-panel"><header><b>Comments</b><button onClick={()=>setCommentOpen(false)}><X/></button></header><div className="reel-comments-list">{list.map(c=><p key={c.id}><b>{c.author?.full_name||"Member"}</b> {c.content}</p>)}{!list.length&&<small>No comments yet.</small>}</div><form onSubmit={submitComment}><input value={commentText} onChange={e=>setCommentText(e.target.value)} placeholder="Write a comment…"/><button disabled={!commentText.trim()}><Send/></button></form></section>}
  </article>;
}

function PostCard({post,context}){
    const {user,viewedPostsRef,setError,setPostStats,reactions,comments,react,openUserProfile,openPostVideo,postStats,editPost,deletePost,savePost,sharePost,addPostToStory,savedIds,comment,editComment,deleteComment}=context;
    const postElement=useRef(null);
    useEffect(()=>{
      if(!user||post.user_id===user.id)return;
      const viewKey=`${user.id}:${post.id}`;if(viewedPostsRef.current.has(viewKey))return;
      const node=postElement.current;if(!node)return;
      const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
        if(entry.isIntersecting&&entry.intersectionRatio>=0.55&&!viewedPostsRef.current.has(viewKey)){
          viewedPostsRef.current.add(viewKey);
          supabase.from("post_views").upsert({post_id:post.id,user_id:user.id},{onConflict:"post_id,user_id",ignoreDuplicates:true}).select("id").then(({data,error:e})=>{if(e)setError(e.message);else if(data?.length)setPostStats(prev=>({...prev,[post.id]:{likes:prev[post.id]?.likes||0,views:(prev[post.id]?.views||0)+1}}));});
        }
      }),{threshold:[0.25,0.55,0.8]});
      observer.observe(node);return()=>observer.disconnect();
    },[post.id,user?.id]);
    const [captionExpanded,setCaptionExpanded]=useState(false);const [captionNeedsToggle,setCaptionNeedsToggle]=useState(false);const captionTextRef=useRef(null);const [commentText,setCommentText]=useState("");const [replyTo,setReplyTo]=useState(null);const [editing,setEditing]=useState(false);const [editText,setEditText]=useState(post.content||"");const [showComments,setShowComments]=useState(false);const [reactionPicker,setReactionPicker]=useState(false);const holdTimer=useRef(null);const suppressReactionClick=useRef(false);const [commentEditing,setCommentEditing]=useState(null);const [commentEditText,setCommentEditText]=useState("");const author=post.author||{};const mine=reactions[post.id];const list=comments[post.id]||[];
    const startReactionHold=()=>{suppressReactionClick.current=false;holdTimer.current=window.setTimeout(()=>{suppressReactionClick.current=true;setReactionPicker(true);},450);};
    const cancelReactionHold=()=>{if(holdTimer.current){window.clearTimeout(holdTimer.current);holdTimer.current=null;}};
    const chooseReaction=value=>{setReactionPicker(false);react(post.id,value);};
    // Normalize every supported media field so legacy and new video posts render reliably.
    let rawMedia=post.media_urls;
    if(typeof rawMedia==="string"){try{const parsed=JSON.parse(rawMedia);rawMedia=Array.isArray(parsed)?parsed:[rawMedia];}catch{rawMedia=[rawMedia];}}
    const media=Array.isArray(rawMedia)&&rawMedia.length?rawMedia.filter(Boolean):[post.video_url,post.media_url,post.image_url].filter(Boolean);
    const hasPhotoMedia=media.some(src=>!(/\.(mp4|webm|ogg|mov|m4v)(\?|$)/i.test(String(src))||/\/(video|videos)\//i.test(String(src))))&&post.post_type!=="video";
    const singleVideoMedia=media.length===1&&(post.post_type==="video"||post.media_type==="video"||post.video_url===media[0]||/\.(mp4|webm|ogg|mov|m4v)(\?|$)/i.test(String(media[0]))||/\/(video|videos)\//i.test(String(media[0])));
    useEffect(()=>{const node=captionTextRef.current;if(!node||!post.content||captionExpanded)return;const measure=()=>{setCaptionNeedsToggle(node.scrollHeight>node.clientHeight+2);};measure();const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(measure):null;observer?.observe(node);window.addEventListener("resize",measure);return()=>{observer?.disconnect();window.removeEventListener("resize",measure);};},[post.content,post.text_font,post.text_background,hasPhotoMedia]);
    return <article ref={postElement} data-post-id={post.id} className="post-card"><header className="post-head"><button className="profile-open-avatar" onClick={()=>openUserProfile(post.user_id)} aria-label="Open profile"><Avatar src={author.avatar_url} name={author.full_name} verified={author.is_verified}/></button><div className="post-author"><strong><button className="author-link" onClick={()=>openUserProfile(post.user_id)}>{author.full_name||"SynMeet member"}</button> {author.is_verified&&<BadgeCheck className="verified-badge" title="Verified"/>}</strong><span>{author.username?`@${author.username} · `:""}{fmt(post.created_at)} · {post.audience||"public"}</span></div>
      {post.user_id===user?.id&&<div className="post-menu-wrap"><button className="icon-btn" onClick={()=>setEditing(v=>!v)}><MoreHorizontal/></button>{editing&&<div className="post-menu"><button onClick={()=>setEditing("edit")}><Edit3 size={15}/> Edit</button><button className="danger-text" onClick={()=>deletePost(post.id)}><Trash2 size={15}/> Delete</button></div>}</div>}</header>
      {editing==="edit"&&<div className="edit-inline"><textarea value={editText} onChange={e=>setEditText(e.target.value)}/><button className="primary" onClick={()=>{editPost(post.id,editText);setEditing(false);}}>Save</button></div>}
      {post.content&&<div className={`post-text post-text-${post.text_background||"plain"} post-font-${post.text_font||"default"}${hasPhotoMedia?" post-text-photo-caption":""}`} style={{fontFamily:CAPTION_FONT_FAMILIES[post.text_font]||CAPTION_FONT_FAMILIES.default,fontSize:hasPhotoMedia?16:18,lineHeight:1.45,minHeight:0,padding:hasPhotoMedia?"10px 14px":"",margin:"8px 0 10px",textAlign:"left",fontWeight:hasPhotoMedia?600:undefined}}><p ref={captionTextRef} style={{fontFamily:"inherit",fontSize:"inherit",lineHeight:"inherit",margin:0,padding:0,...(!captionExpanded?{display:"-webkit-box",WebkitBoxOrient:"vertical",WebkitLineClamp:2,overflow:"hidden",textOverflow:"ellipsis"}:{display:"block",maxHeight:"none",overflow:"visible"})}}>{post.content}</p>{captionNeedsToggle&&<button type="button" className="caption-more-button" onClick={()=>setCaptionExpanded(v=>!v)} style={{display:"inline-block",border:0,background:"transparent",color:"var(--primary,#1877f2)",fontWeight:600,cursor:"pointer",padding:0,whiteSpace:"nowrap",marginTop:captionExpanded?4:0}}>{captionExpanded?"See less":"See more"}</button>}</div>}{post.feeling&&<p className="muted small">Feeling {post.feeling}</p>}
      {media.length>0&&<div className="post-media-grid" style={{display:"grid",gridTemplateColumns:media.length===1?"minmax(0,1fr)":"repeat(2,minmax(0,1fr))",width:"auto",maxWidth:"none",minWidth:0,boxSizing:"border-box",margin:"10px -14px",gap:4,justifyItems:"stretch",alignItems:"stretch"}}>{media.map((src,i)=>{
        const isVideo=post.post_type==="video"||post.media_type==="video"||post.video_url===src||/\.(mp4|webm|ogg|mov|m4v)(\?|$)/i.test(String(src))||/\/(video|videos)\//i.test(String(src));
        return isVideo
          ? <PostFeedVideo key={src+i} src={src} onOpen={()=>openPostVideo?.(post,src)}/>
          : <img key={src+i} src={src} alt="Post media" style={{display:"block",width:"100%",maxWidth:"100%",height:"auto",minWidth:0,objectFit:"cover",objectPosition:"center center",borderRadius:0,justifySelf:"stretch"}}/>;
      })}</div>}
      <div className="post-stats"><span>{REACTION_ICON[mine]||"👍"} {postStats[post.id]?.likes||0} likes · {list.length} comments · {postStats[post.id]?.views||0} views</span><button onClick={()=>setShowComments(v=>!v)}>View comments</button></div>
      <div className="post-actions">
        <div className="reaction-wrap">
          <button type="button" className={mine?"active":""} onPointerDown={startReactionHold} onPointerUp={cancelReactionHold} onPointerLeave={cancelReactionHold} onPointerCancel={cancelReactionHold} onContextMenu={e=>{e.preventDefault();setReactionPicker(true);}} onClick={()=>{if(suppressReactionClick.current){suppressReactionClick.current=false;return;}react(post.id,mine?"like":"like");}}>
            {mine==="like"?<ThumbsUp size={18} fill="currentColor"/>:mine?<span>{REACTION_ICON[mine]}</span>:<ThumbsUp size={18}/>} React
          </button>
          {reactionPicker&&<div className="post-reaction-picker">{["love","wow","haha","sad"].map(r=><button type="button" key={r} title={r} onClick={()=>chooseReaction(r)}>{REACTION_ICON[r]}</button>)}</div>}
        </div>
        <button type="button" onClick={()=>setShowComments(v=>!v)}><MessageCircle size={18}/> Comment</button>
        <button type="button" onClick={()=>sharePost(post)}><Share2 size={18}/> Share</button>
        <button type="button" onClick={()=>addPostToStory(post)}><Plus size={18}/> Story</button>
        <button type="button" className={savedIds.includes(post.id)?"active":""} aria-pressed={savedIds.includes(post.id)} title={savedIds.includes(post.id)?"Remove from saved posts":"Save this post"} onClick={()=>savePost(post.id)}><Bookmark size={18} fill={savedIds.includes(post.id)?"currentColor":"none"}/> Save</button>
      </div>
      {showComments&&<div className="comments">{list.filter(c=>!c.parent_id).map(c=><div className="comment" key={c.id}>
        <Avatar size={34} src={c.author?.avatar_url} name={c.author?.full_name}/>
        <div className="comment-bubble"><strong>{c.author?.full_name||"SynMeet member"}</strong>{c.author?.username&&<small className="comment-username">@{c.author.username}</small>}
          {commentEditing===c.id?<form className="comment-form" onSubmit={e=>{e.preventDefault();editComment(c.id,commentEditText);setCommentEditing(null);}}><input value={commentEditText} onChange={e=>setCommentEditText(e.target.value)} autoFocus/><button className="send-btn"><Save size={15}/></button></form>:<p>{c.content}</p>}
          <small>{fmt(c.created_at)}{c.updated_at&&c.updated_at!==c.created_at?" · edited":""}</small>
          <div className="comment-controls">
            <button className="comment-reply" type="button" onClick={()=>setReplyTo(replyTo===c.id?null:c.id)}>Reply</button>
            {c.user_id===user?.id&&<button className="comment-reply" type="button" onClick={()=>{setCommentEditing(c.id);setCommentEditText(c.content);}}>Edit</button>}
            {c.user_id===user?.id&&<button className="comment-reply" type="button" onClick={()=>deleteComment(c.id)}>Delete</button>}
          </div>
          {list.filter(r=>r.parent_id===c.id).map(r=><div className="comment-reply-bubble" key={r.id}><Avatar size={26} src={r.author?.avatar_url} name={r.author?.full_name}/><div><strong>{r.author?.full_name||"SynMeet member"}</strong>{r.author?.username&&<small>@{r.author.username}</small>}{commentEditing===r.id?<form className="comment-form" onSubmit={e=>{e.preventDefault();editComment(r.id,commentEditText);setCommentEditing(null);}}><input value={commentEditText} onChange={e=>setCommentEditText(e.target.value)}/><button className="send-btn"><Save size={14}/></button></form>:<p>{r.content}</p>}<small>{fmt(r.created_at)}</small>{r.user_id===user?.id&&<div className="comment-controls"><button className="comment-reply" type="button" onClick={()=>{setCommentEditing(r.id);setCommentEditText(r.content);}}>Edit</button><button className="comment-reply" type="button" onClick={()=>deleteComment(r.id)}>Delete</button></div>}</div></div>)}
          {replyTo===c.id&&<form className="comment-form" onSubmit={e=>{e.preventDefault();if(commentText.trim()){comment(post.id,commentText.trim(),c.id);setCommentText("");setReplyTo(null);}}}><input value={commentText} onChange={e=>setCommentText(e.target.value)} placeholder="Write a reply…"/><button className="send-btn"><Send size={16}/></button></form>}
        </div></div>)}<form className="comment-form" onSubmit={e=>{e.preventDefault();if(commentText.trim()){comment(post.id,commentText.trim());setCommentText("");}}}><input value={commentText} onChange={e=>setCommentText(e.target.value)} placeholder="Write a comment…"/><button className="send-btn"><Send size={16}/></button></form></div>}
    </article>;
  }

export default function App() {
  const [session,setSession]=useState(null),[authReady,setAuthReady]=useState(false);
  const [savedAccounts,setSavedAccounts]=useState(()=>{try{return JSON.parse(localStorage.getItem("synmeet_saved_accounts")||"[]");}catch{return [];}});
  const [showSplash,setShowSplash]=useState(true);
  const [isOnline,setIsOnline]=useState(()=>typeof navigator==="undefined"?true:navigator.onLine);
  const [addAccountFlow,setAddAccountFlow]=useState(false);
  const [selectedReelId,setSelectedReelId]=useState(null),[feedRounds,setFeedRounds]=useState(0),[reelRounds,setReelRounds]=useState(0);
  const [selectedPostVideo,setSelectedPostVideo]=useState(null);
  const [pendingPostId,setPendingPostId]=useState(null);
  const [welcomeStep,setWelcomeStep]=useState(-1);
  const [friendsModalOpen,setFriendsModalOpen]=useState(false),[friendSearch,setFriendSearch]=useState("");
  const [notificationDeleteMode,setNotificationDeleteMode]=useState(false),[selectedNotificationIds,setSelectedNotificationIds]=useState([]),[deletingNotifications,setDeletingNotifications]=useState(false);
  const reelsFeedRef=useRef(null);
  const [composerOpen,setComposerOpen]=useState(false),[postFilter,setPostFilter]=useState("none"),[previewUrls,setPreviewUrls]=useState([]);
  const [activeStoryIndex,setActiveStoryIndex]=useState(null);
  const [storyComposerOpen,setStoryComposerOpen]=useState(false),[storyText,setStoryText]=useState(""),[storyFile,setStoryFile]=useState(null),[storyBackground,setStoryBackground]=useState("blue"),[storyPosting,setStoryPosting]=useState(false);
  const [storyReaction,setStoryReaction]=useState(""),[storyViewCounts,setStoryViewCounts]=useState({});
  const [shareTarget,setShareTarget]=useState(null),[shareRecipients,setShareRecipients]=useState([]),[shareSending,setShareSending]=useState(false);
  const user=session?.user;
  const [page,setPage]=useState("Home"),[menuOpen,setMenuOpen]=useState(false),[dark,setDark]=useState(()=>typeof window!=="undefined"&&!!window.matchMedia?.("(prefers-color-scheme: dark)").matches);
  const postsLoadedUserRef=useRef(null);
  const savingPostIdsRef=useRef(new Set());
  const savingPostTargetsRef=useRef(new Map());
  const homeFeedLoadLock=useRef(false);
  const reelFeedLoadLock=useRef(false);
  const [selectedUser,setSelectedUser]=useState(null),[selectedUserPosts,setSelectedUserPosts]=useState([]),[selectedUserReels,setSelectedUserReels]=useState([]),[selectedRelationship,setSelectedRelationship]=useState(null),[addMenuOpen,setAddMenuOpen]=useState(false);
  const [profile,setProfile]=useState(null),[posts,setPosts]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState("");
  const [search,setSearch]=useState(""),[people,setPeople]=useState([]),[friends,setFriends]=useState([]),[friendProfiles,setFriendProfiles]=useState({}),[incoming,setIncoming]=useState([]),[outgoing,setOutgoing]=useState([]),[following,setFollowing]=useState([]);
  const [postText,setPostText]=useState(""),[postFiles,setPostFiles]=useState([]),[posting,setPosting]=useState(false),[audience,setAudience]=useState("public"),[feeling,setFeeling] = useState("");
  const [mentionQuery,setMentionQuery]=useState(null);
  const [offlineModeEnabled,setOfflineModeEnabled]=useState(()=>localStorage.getItem("synmeet_offline_mode")==="true");
  const [offlineModeActive,setOfflineModeActive]=useState(false);
  const [activityLimitEnabled,setActivityLimitEnabled]=useState(()=>localStorage.getItem("synmeet_activity_limit")!=="false");
  const [activityElapsed,setActivityElapsed]=useState(0),[showActivityLimit,setShowActivityLimit]=useState(false),[activityLimitIgnored,setActivityLimitIgnored]=useState(false),[activityThreshold,setActivityThreshold]=useState(3600);
  const [reelFile,setReelFile]=useState(null),[reelCaption,setReelCaption]=useState(""),[reelCaptionFont,setReelCaptionFont]=useState("default"),[reelPublishing,setReelPublishing]=useState(false),[reelPreviewUrl,setReelPreviewUrl]=useState("");
  const [reactions,setReactions]=useState({}),[comments,setComments]=useState({}),[postStats,setPostStats]=useState({}),[savedIds,setSavedIds]=useState([]),[savedReelIds,setSavedReelIds]=useState([]),[notifications,setNotifications]=useState([]),[publishToast,setPublishToast]=useState("");
  const [stories,setStories]=useState([]),[reels,setReels]=useState([]),[groups,setGroups]=useState([]),[groupMembers,setGroupMembers]=useState([]);
  const [conversations,setConversations]=useState([]),[activeConversation,setActiveConversation]=useState(null),[messages,setMessages]=useState([]),[messageText,setMessageText]=useState(""),[messengerSearch,setMessengerSearch]=useState("");
  const [chatThemeOpen,setChatThemeOpen]=useState(false),[chatThemes,setChatThemes]=useState(()=>{try{return JSON.parse(localStorage.getItem("synmeet-chat-themes")||"{}")}catch{return {}}});
  const chatMessagesRef=useRef(null);
  const typingChannelRef=useRef(null),typingStopTimerRef=useRef(null);
  const [friendIsTyping,setFriendIsTyping]=useState(false);
  const [chatAction,setChatAction]=useState(null),[mediaViewer,setMediaViewer]=useState(null),[profileBlockedByThem,setProfileBlockedByThem]=useState(false),[blockedByUsers,setBlockedByUsers]=useState([]),[mutedConversationIds,setMutedConversationIds]=useState([]);
  const [onlineUserIds,setOnlineUserIds]=useState(()=>new Set());
  // One-to-one WebRTC voice calling (Supabase Realtime is used only for signaling).
  const [voiceCall,setVoiceCall]=useState(null),[voiceMuted,setVoiceMuted]=useState(false),[voiceElapsed,setVoiceElapsed]=useState(0),[voiceCallLogs,setVoiceCallLogs]=useState([]);
  const voicePcRef=useRef(null),voiceLocalStreamRef=useRef(null),voiceRemoteAudioRef=useRef(null),voiceSignalChannelRef=useRef(null);
  const voiceCallRef=useRef(null),voicePendingCandidatesRef=useRef([]),voiceLocalCandidatesRef=useRef([]),voiceSignalReadyRef=useRef(false);
  const voiceRingtoneRef=useRef({context:null,timer:null});
  const saveVoiceCallLog=(entry)=>{if(!user?.id)return;setVoiceCallLogs(previous=>{const next=[{...entry,updatedAt:Date.now()},...previous.filter(x=>x.id!==entry.id)].slice(0,100);try{localStorage.setItem(`synmeet-voice-logs-${user.id}`,JSON.stringify(next));}catch{}return next;});};
  useEffect(()=>{if(!user?.id)return;try{setVoiceCallLogs(JSON.parse(localStorage.getItem(`synmeet-voice-logs-${user.id}`)||"[]"));}catch{setVoiceCallLogs([]);}},[user?.id]);
  // Keep the latest signal handler without rebuilding the Realtime subscription.
  const voiceSignalHandlerRef=useRef(null);
  const isSynMeetAdmin=(user?.email||"").toLowerCase()==="shoebrahmanmahid@gmail.com";
  const [adminUsers,setAdminUsers]=useState([]),[adminTarget,setAdminTarget]=useState(null),[adminDetails,setAdminDetails]=useState(null),[adminExpandedFriendId,setAdminExpandedFriendId]=useState(null),[adminReportReason,setAdminReportReason]=useState("Unusual posting activity"),[adminBusy,setAdminBusy]=useState(false),[myRestriction,setMyRestriction]=useState(null),[restrictionChecked,setRestrictionChecked]=useState(false);
  const [authOpen,setAuthOpen]=useState(false),[authMode,setAuthMode]=useState("login"),[authName,setAuthName]=useState(""),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[authBusy,setAuthBusy]=useState(false),[authError,setAuthError]=useState(""),[authMessage,setAuthMessage]=useState("");
  const [thoughts,setThoughts]=useState([]),[thoughtText,setThoughtText]=useState(""),[thoughtColor,setThoughtColor]=useState("#ffffff"),[thoughtSaving,setThoughtSaving]=useState(false);
  const [profileEdit,setProfileEdit]=useState(false),[profileName,setProfileName]=useState(""),[username,setUsername]=useState(""),[bio,setBio]=useState(""),[privacy,setPrivacy]=useState(false);
  const [groupName,setGroupName]=useState(""),[groupDescription,setGroupDescription]=useState(""),[groupPrivacy,setGroupPrivacy]=useState("public");
  const [messengerMenu,setMessengerMenu]=useState(false),[groupCreateOpen,setGroupCreateOpen]=useState(false),[groupNameDraft,setGroupNameDraft]=useState(""),[groupSelected,setGroupSelected]=useState([]),[groupAvatarFile,setGroupAvatarFile]=useState(null),[groupDetailsOpen,setGroupDetailsOpen]=useState(false),[privateSetupOpen,setPrivateSetupOpen]=useState(false),[privatePassword,setPrivatePassword]=useState(""),[privateUnlocked,setPrivateUnlocked]=useState(false),[privateSetupMode,setPrivateSetupMode]=useState(false),[messageAction,setMessageAction]=useState(null),[privateSelectOpen,setPrivateSelectOpen]=useState(false),[privateSelected,setPrivateSelected]=useState([]),[pendingPrivateOpen,setPendingPrivateOpen]=useState(null),[privateAction,setPrivateAction]=useState(null);
  const [targetEmail,setTargetEmail]=useState("");
  const [hobby,setHobby]=useState(""),[publicEmail,setPublicEmail]=useState(""),[address,setAddress]=useState(""),[school,setSchool]=useState(""),[company,setCompany]=useState(""),[hometown,setHometown]=useState("");
  const [language,setLanguage]=useState("en"),[policyOpen,setPolicyOpen]=useState(false),[policyBusy,setPolicyBusy]=useState(false);
  const [textBackground,setTextBackground]=useState("plain"),[textFont,setTextFont]=useState("default"),[showMessageEmoji,setShowMessageEmoji]=useState(false);
  const [blockedUsers,setBlockedUsers]=useState([]),[installPrompt,setInstallPrompt]=useState(null),[dashboard,setDashboard]=useState([]),[showEarn,setShowEarn]=useState(false),[updateReady,setUpdateReady]=useState(false),[updating,setUpdating]=useState(false),[updateDone,setUpdateDone]=useState(false);
  const [highlightRows,setHighlightRows]=useState([]),[highlightPicker,setHighlightPicker]=useState(false),[profileCounts,setProfileCounts]=useState({friends:0,followers:0,following:0}),[selectedCounts,setSelectedCounts]=useState({friends:0,followers:0,following:0});
  const viewedPostsRef=useRef(new Set());
  const postInput=useRef(null),videoInput=useRef(null),postTextarea=useRef(null),storyInput=useRef(null),reelInput=useRef(null),avatarInput=useRef(null),coverInput=useRef(null),chatImageInput=useRef(null),privateLongPressTimer=useRef(null),suppressPrivateOpen=useRef(false);
  const t=(en,bn)=>language==="bn"?bn:en;
  const displayName=profile?.full_name||user?.user_metadata?.full_name||user?.email||"SynMeet User";
  const filterOptions={none:"None",vivid:"Vivid",warm:"Warm",cool:"Cool",mono:"Mono",fade:"Fade",vintage:"Vintage"};
  const filterCss={none:"none",vivid:"saturate(1.55) contrast(1.08)",warm:"sepia(.22) saturate(1.2)",cool:"hue-rotate(12deg) saturate(1.08)",mono:"grayscale(1)",fade:"brightness(1.08) contrast(.86) saturate(.8)",vintage:"sepia(.35) contrast(.92) saturate(.85)"};
  useEffect(()=>{if(!user?.id||!activityLimitEnabled||activityLimitIgnored)return;const key=`synmeet_activity_${user.id}_${new Date().toDateString()}`;let start=Number(localStorage.getItem(key)||0);if(!Number.isFinite(start))start=0;setActivityElapsed(start);const timer=window.setInterval(()=>{if(document.visibilityState==="visible"){start+=1;try{localStorage.setItem(key,String(start));}catch{}setActivityElapsed(start);if(start>=activityThreshold)setShowActivityLimit(true);}},1000);return()=>window.clearInterval(timer);},[user?.id,activityLimitEnabled,activityLimitIgnored,activityThreshold]);
  const setActivityReminder=hours=>{const key=`synmeet_activity_${user.id}_${new Date().toDateString()}`;try{localStorage.setItem(key,"0");}catch{}setActivityElapsed(0);setActivityThreshold(hours*3600);setShowActivityLimit(false);};
  const ignoreActivityLimitToday=()=>{setActivityLimitIgnored(true);setShowActivityLimit(false);try{localStorage.setItem(`synmeet_activity_ignored_${user.id}_${new Date().toDateString()}`,"1");}catch{}};
  useEffect(()=>{if(!user?.id)return;setActivityLimitIgnored(localStorage.getItem(`synmeet_activity_ignored_${user.id}_${new Date().toDateString()}`)==="1");},[user?.id]);
  useEffect(()=>{if(!reelFile){setReelPreviewUrl("");return;}const url=URL.createObjectURL(reelFile);setReelPreviewUrl(url);return()=>URL.revokeObjectURL(url);},[reelFile]);

  useEffect(()=>{
    const media=window.matchMedia?.("(prefers-color-scheme: dark)");
    if(!media)return;
    const syncTheme=e=>setDark(e.matches);
    media.addEventListener?.("change",syncTheme);
    return ()=>media.removeEventListener?.("change",syncTheme);
  },[]);

  useEffect(()=>{
    const urls=postFiles.map(file=>file.type.startsWith("image/")?URL.createObjectURL(file):null);
    setPreviewUrls(urls);
    return ()=>urls.forEach(url=>url&&URL.revokeObjectURL(url));
  },[postFiles]);

  useEffect(()=>{
    if(!("serviceWorker" in navigator))return;
    navigator.serviceWorker.register("/sw.js").then(reg=>{
      if(reg.waiting)setUpdateReady(true);
      reg.update().catch(()=>{});
      reg.addEventListener("updatefound",()=>{const worker=reg.installing;if(!worker)return;worker.addEventListener("statechange",()=>{if(worker.state==="installed"&&navigator.serviceWorker.controller)setUpdateReady(true);});});
    }).catch(e=>console.warn("PWA service worker:",e));
    navigator.serviceWorker.addEventListener("controllerchange",()=>{if(updating)window.location.reload();});
  },[updating]);
  const applyUpdate=()=>{setUpdating(true);setUpdateDone(false);navigator.serviceWorker?.getRegistration().then(reg=>{if(!reg?.waiting){window.location.reload();return;}window.setTimeout(()=>setUpdateDone(true),1800);window.setTimeout(()=>reg.waiting.postMessage({type:"SKIP_WAITING"}),2600);});};
  useEffect(()=>{
    const handler=e=>{e.preventDefault();setInstallPrompt(e);};
    window.addEventListener("beforeinstallprompt",handler);
    return ()=>window.removeEventListener("beforeinstallprompt",handler);
  },[]);
  useEffect(()=>{if(profile&&!profile.policy_accepted_at)setPolicyOpen(true);else setPolicyOpen(false);},[profile?.id,profile?.policy_accepted_at]);
  useEffect(()=>{
    if(!user?.id||!user?.email)return;
    setSavedAccounts(prev=>{
      const next=[{id:user.id,email:user.email,name:profile?.full_name||user.user_metadata?.full_name||user.email},...prev.filter(a=>a.id!==user.id)].slice(0,8);
      try{localStorage.setItem("synmeet_saved_accounts",JSON.stringify(next));}catch{}
      return next;
    });
  },[user?.id,user?.email,profile?.full_name]);
  useEffect(()=>{if(!user){setHighlightRows([]);return;}supabase.from("story_highlights").select("id,story_id,title,created_at,stories(id,user_id,media_url,media_type,text_content,text_background)").eq("user_id",user.id).order("created_at",{ascending:false}).then(({data,error:e})=>{if(e)setError(e.message);else setHighlightRows(data||[]);});},[user?.id]);
  useEffect(()=>{if(!user){setBlockedUsers([]);return;}supabase.from("user_blocks").select("blocked_id").eq("blocker_id",user.id).then(({data,error:e})=>{if(e)setError(e.message);else setBlockedUsers(data||[]);});},[user?.id]);
  useEffect(()=>{
    const splashTimer=window.setTimeout(()=>setShowSplash(false),2000);
    return ()=>window.clearTimeout(splashTimer);
  },[]);
  useEffect(()=>{
    if(!user?.id)return;
    const key=`synmeet_welcome_seen_${user.id}`;
    if(localStorage.getItem(key)!=="1")setWelcomeStep(0);
  },[user?.id]);

  useEffect(()=>{
    const onKeyDown=e=>{if(e.key==="Escape"){setActiveStoryIndex(null);setComposerOpen(false);setAddMenuOpen(false);}if(activeStoryIndex!==null&&e.key==="ArrowRight")moveStory(1);if(activeStoryIndex!==null&&e.key==="ArrowLeft")moveStory(-1);};
    window.addEventListener("keydown",onKeyDown);return()=>window.removeEventListener("keydown",onKeyDown);
  },[activeStoryIndex,stories.length]);

  useEffect(()=>{
    if(activeStoryIndex===null) return;
    const activeStory=stories[activeStoryIndex];
    if(activeStory?.media_type==="video")return;
    const timer=window.setTimeout(()=>{
      setActiveStoryIndex(index=>index===null?null:(index+1<stories.length?index+1:null));
      setStoryReaction("");
    },6000);
    return ()=>window.clearTimeout(timer);
  },[activeStoryIndex,stories.length]);

  const openStory=index=>{if(index<0||index>=stories.length)return;setStoryReaction("");setActiveStoryIndex(index);};
  useEffect(()=>{
    if(activeStoryIndex===null||!user)return;
    const story=stories[activeStoryIndex];
    if(!story||story.user_id===user.id)return;
    let cancelled=false;
    supabase.from("story_views").upsert({story_id:story.id,viewer_id:user.id},{onConflict:"story_id,viewer_id",ignoreDuplicates:true}).select("story_id").then(({data,error:e})=>{
      if(cancelled)return;
      if(e){setError(e.message);return;}
      if(data?.length)setStoryViewCounts(v=>({...v,[story.id]:(v[story.id]||0)+1}));
    });
    return()=>{cancelled=true;};
  },[activeStoryIndex]);
  const moveStory=direction=>setActiveStoryIndex(index=>{
    if(index===null)return null;
    const next=index+direction;
    if(next<0)return 0;
    return next>=stories.length?null:next;
  });
  const retryStoryImage=async(story,event)=>{
    const img=event.currentTarget;
    if(img.dataset.retried==="yes") { img.style.display="none"; return; }
    img.dataset.retried="yes";
    try{
      const marker="/object/public/stories/";
      const at=(story.media_url||"").indexOf(marker);
      if(at<0) throw new Error("Not a public story URL");
      const path=decodeURIComponent(story.media_url.slice(at+marker.length).split("?")[0]);
      const {data,error}=await supabase.storage.from("stories").createSignedUrl(path,3600);
      if(error||!data?.signedUrl) throw error||new Error("Could not sign story URL");
      img.src=data.signedUrl;
    }catch{
      img.style.display="none";
      img.parentElement?.classList.add("media-unavailable");
    }
  };

  useEffect(()=>{
    const updateOnline=()=>setIsOnline(navigator.onLine);
    window.addEventListener("online",updateOnline);window.addEventListener("offline",updateOnline);
    return()=>{window.removeEventListener("online",updateOnline);window.removeEventListener("offline",updateOnline);};
  },[]);

  useEffect(()=>{
    let alive=true;
    supabase.auth.getSession().then(({data,error:e})=>{if(alive){if(e)setError(e.message);setSession(data?.session||null);setAuthReady(true);}});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>{setSession(s);setAuthReady(true);});
    return()=>{alive=false;subscription.unsubscribe();};
  },[]);

  const loadProfile=useCallback(async()=>{
    if(!user){setProfile(null);return;}
    const {data,error:e}=await supabase.from("profiles").select("*").eq("id",user.id).maybeSingle();
    if(e){setError(e.message);return;}
    if(!data){const {data:created,error:ce}=await supabase.from("profiles").upsert({id:user.id,full_name:user.user_metadata?.full_name||"SynMeet User"},{onConflict:"id"}).select().single();if(ce)setError(ce.message);else setProfile(created);}
    else setProfile(data);
    const p=data||{};
    const [fc,fl,fg]=await Promise.all([
      supabase.from("friend_requests").select("id",{count:"exact",head:true}).eq("status","accepted").or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`),
      supabase.from("follows").select("follower_id",{count:"exact",head:true}).eq("following_id",user.id),
      supabase.from("follows").select("following_id",{count:"exact",head:true}).eq("follower_id",user.id)
    ]);
    setProfileCounts({friends:fc.count||0,followers:fl.count||0,following:fg.count||0});
    const p0=p;setProfileName(p0.full_name||user.user_metadata?.full_name||"");setUsername(p0.username||"");setBio(p0.bio||"");setPrivacy(!!p0.is_private);setHobby(p0.hobby||"");setPublicEmail(p0.public_email||"");setAddress(p0.address||"");setSchool(p0.school||"");setCompany(p0.company||"");setHometown(p0.hometown||"");setLanguage(p0.language||"en");
  },[user?.id]);

  const loadPosts=useCallback(async({showLoading=false}={})=>{
    if(showLoading)setLoading(true);
    const {data,error:e}=await supabase.from("posts").select("*").order("created_at",{ascending:false}).limit(1000);
    if(e){setError(e.message);if(showLoading)setLoading(false);return;}
    const ids=[...new Set((data||[]).map(p=>p.user_id))];let map={};
    if(ids.length){const {data:ps,error:pe}=await supabase.from("profiles").select("id,full_name,username,avatar_url,is_verified").in("id",ids);if(pe)setError(pe.message);map=Object.fromEntries((ps||[]).map(p=>[p.id,p]));}
    const hiddenIds=new Set([...blockedUsers.map(x=>x.blocked_id),...blockedByUsers]);
    setPosts((data||[]).filter(p=>!hiddenIds.has(p.user_id)).map(p=>({...p,author:map[p.user_id]||{}})));setLoading(false);
  },[blockedUsers,blockedByUsers]);

  const loadSocial=useCallback(async()=>{
    if(!user){setFriends([]);setIncoming([]);setOutgoing([]);setFollowing([]);setSavedIds([]);setSavedReelIds([]);setNotifications([]);setStories([]);setReels([]);setThoughts([]);return;}
    const [fr,req,outReq,fol,sav,savReels,noti,st,rl,gr,mem]=await Promise.all([
      supabase.from("friend_requests").select("*").or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`).eq("status","accepted"),
      supabase.from("friend_requests").select("*").eq("receiver_id",user.id).eq("status","pending"),
      supabase.from("friend_requests").select("*").eq("sender_id",user.id).eq("status","pending"),
      supabase.from("follows").select("following_id").eq("follower_id",user.id),
      supabase.from("saved_posts").select("post_id").eq("user_id",user.id),
      supabase.from("saved_reels").select("reel_id").eq("user_id",user.id),
      supabase.from("notifications").select("*").eq("user_id",user.id).order("created_at",{ascending:false}).limit(50),
      supabase.from("stories").select("*").gt("expires_at",new Date().toISOString()).order("created_at",{ascending:false}),
      supabase.from("reels").select("*").order("created_at",{ascending:false}).limit(200),
      supabase.from("social_groups").select("*").order("created_at",{ascending:false}),
      supabase.from("group_members").select("group_id,role").eq("user_id",user.id)
    ]);
    for(const r of [fr,req,outReq,fol,sav,savReels,noti,st,rl,gr,mem])if(r.error)setError(r.error.message);
    const senderIds=[...new Set((req.data||[]).map(x=>x.sender_id))];let senderMap={};
    if(senderIds.length){const {data:senders,error:se}=await supabase.from("profiles").select("id,full_name,username,avatar_url,is_verified").in("id",senderIds);if(se)setError(se.message);senderMap=Object.fromEntries((senders||[]).map(p=>[p.id,p]));}
    setFriends(fr.data||[]);setOutgoing(outReq.data||[]);
    const {count:followerCount}=await supabase.from("follows").select("follower_id",{count:"exact",head:true}).eq("following_id",user.id);
    setProfileCounts({friends:(fr.data||[]).length,followers:followerCount||0,following:(fol.data||[]).length});
    const friendIds=[...new Set((fr.data||[]).map(x=>x.sender_id===user.id?x.receiver_id:x.sender_id))];
    if(friendIds.length){
      const {data:fps,error:fpe}=await supabase.from("profiles").select("id,full_name,username,avatar_url,is_verified").in("id",friendIds);
      if(fpe)setError(fpe.message);
      setFriendProfiles(Object.fromEntries((fps||[]).map(p=>[p.id,p])));
    }else setFriendProfiles({});
    const thoughtUserIds=[user.id,...friendIds];
    const {data:thoughtRows,error:thoughtError}=await supabase.from("user_thoughts").select("user_id,thought_text,background_color,updated_at").in("user_id",thoughtUserIds);
    if(thoughtError)setError(thoughtError.message);
    const freshThoughts=(thoughtRows||[]).filter(x=>x.updated_at&&Date.now()-new Date(x.updated_at).getTime()<10*60*60*1000);
    setThoughts(freshThoughts);
    const ownThought=freshThoughts.find(x=>x.user_id===user.id);
    if(!ownThought&&(thoughtRows||[]).some(x=>x.user_id===user.id)){await supabase.from("user_thoughts").delete().eq("user_id",user.id);}setThoughtText(ownThought?.thought_text||"");setThoughtColor(ownThought?.background_color||"#ffffff");
    setIncoming((req.data||[]).map(x=>({...x,sender:senderMap[x.sender_id]||{}})));
    setFollowing((fol.data||[]).map(x=>x.following_id));
    const databaseSavedIds=(sav.data||[]).map(x=>x.post_id);
    // Keep optimistic Save/Unsave choices visible if a background refresh overlaps.
    for(const [postId,wanted] of savingPostTargetsRef.current){
      if(wanted&&!databaseSavedIds.includes(postId))databaseSavedIds.push(postId);
      if(!wanted){const index=databaseSavedIds.indexOf(postId);if(index!==-1)databaseSavedIds.splice(index,1);}
    }
    setSavedIds(databaseSavedIds);setSavedReelIds((savReels.data||[]).map(x=>x.reel_id));
    setNotifications(noti.data||[]);
    const storyRows=st.data||[];
    const {data:storyViewRows,error:storyViewError}=await supabase.from("story_views").select("story_id");
    if(storyViewError)setError(storyViewError.message);
    const viewCounts={};(storyViewRows||[]).forEach(v=>{viewCounts[v.story_id]=(viewCounts[v.story_id]||0)+1;});setStoryViewCounts(viewCounts);
    const storyUserIds=[...new Set(storyRows.map(x=>x.user_id))];
    let storyAuthors={};
    if(storyUserIds.length){const {data:storyProfiles,error:spe}=await supabase.from("profiles").select("id,full_name,username,avatar_url,is_verified").in("id",storyUserIds);if(spe)setError(spe.message);storyAuthors=Object.fromEntries((storyProfiles||[]).map(p=>[p.id,p]));}
    setStories(storyRows.map(x=>({...x,author:storyAuthors[x.user_id]||{}})));

    // Load reel authors so reels can appear in the Home feed with profile details.
    const reelRows = rl.data || [];
    const reelUserIds = [...new Set(reelRows.map(r=>r.user_id))];
    let reelAuthors = {};
    if(reelUserIds.length){
      const {data:reelProfiles,error:rpe}=await supabase
        .from("profiles")
        .select("id,full_name,username,avatar_url,is_verified")
        .in("id",reelUserIds);
      if(rpe)setError(rpe.message);
      reelAuthors=Object.fromEntries((reelProfiles||[]).map(p=>[p.id,p]));
    }
    const reelIds=reelRows.map(r=>r.id);let reelLikeCounts={},reelViewCounts={};
    if(reelIds.length){
      const [likesResult,viewsResult]=await Promise.all([
        supabase.from("reel_likes").select("reel_id,user_id").in("reel_id",reelIds),
        supabase.from("reel_views").select("reel_id,user_id").in("reel_id",reelIds)
      ]);
      if(likesResult.error)setError(likesResult.error.message);if(viewsResult.error)setError(viewsResult.error.message);
      (likesResult.data||[]).forEach(x=>reelLikeCounts[x.reel_id]=(reelLikeCounts[x.reel_id]||0)+1);
      (viewsResult.data||[]).forEach(x=>reelViewCounts[x.reel_id]=(reelViewCounts[x.reel_id]||0)+1);
    }
    // Keep one stable newest-first order for this app session. New content is
    // picked up on a full app refresh, not injected while the user is scrolling.
    const orderedReels=reelRows.slice().sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
    const enrichedReels=orderedReels.map(r=>({...r,like_count:reelLikeCounts[r.id]||0,view_count:reelViewCounts[r.id]||0,author:reelAuthors[r.user_id]||{}}));setReels(enrichedReels);try{localStorage.setItem("synmeet_offline_reels_meta",JSON.stringify(enrichedReels.slice(0,80)));}catch{}
    setGroups(gr.data||[]);
    setGroupMembers(mem.data||[]);
  },[user?.id]);

  const loadInteractions=useCallback(async()=>{
    if(!user){setReactions({});setComments({});return;}
    const postIds=posts.map(p=>p.id);if(!postIds.length){setReactions({});setComments({});return;}
    const [r,c,v]=await Promise.all([
      supabase.from("post_reactions").select("post_id,user_id,reaction").in("post_id",postIds),
      supabase.from("comments").select("id,post_id,user_id,parent_id,content,created_at,updated_at").in("post_id",postIds).order("created_at",{ascending:true}),
      supabase.from("post_views").select("post_id,user_id").in("post_id",postIds)
    ]);
    if(r.error)setError(r.error.message);if(c.error)setError(c.error.message);if(v.error)setError(v.error.message);
    const commentRows=c.data||[];
    const commentUserIds=[...new Set(commentRows.map(x=>x.user_id))];
    let commentProfiles={};
    if(commentUserIds.length){
      const {data:profiles,error:profileError}=await supabase.from("profiles").select("id,full_name,username,avatar_url").in("id",commentUserIds);
      if(profileError)setError(profileError.message);
      commentProfiles=Object.fromEntries((profiles||[]).map(p=>[p.id,p]));
    }
    const mine=Object.fromEntries((r.data||[]).filter(x=>x.user_id===user.id).map(x=>[x.post_id,x.reaction]));
    const byPost={},stats={};(r.data||[]).forEach(x=>{stats[x.post_id]??={likes:0,views:0};stats[x.post_id].likes++;});
    (v.data||[]).forEach(x=>{stats[x.post_id]??={likes:0,views:0};stats[x.post_id].views++;});
    commentRows.forEach(x=>(byPost[x.post_id]??=[]).push({...x,author:commentProfiles[x.user_id]||{}}));setReactions(mine);setComments(byPost);setPostStats(stats);
  },[user?.id,posts]);

  const loadConversations=useCallback(async()=>{
    if(!user){setConversations([]);setBlockedByUsers([]);setMutedConversationIds([]);return;}
    const [{data:members,error:e},{data:blockedByData,error:blockError},{data:muteRows,error:muteError}]=await Promise.all([
      supabase.from("conversation_members").select("conversation_id").eq("user_id",user.id),
      supabase.rpc("synmeet_blocked_by_users"),
      supabase.from("conversation_mutes").select("conversation_id").eq("user_id",user.id)
    ]);
    if(blockError)setError(blockError.message);else setBlockedByUsers(blockedByData||[]);
    if(muteError)setError(muteError.message);else setMutedConversationIds((muteRows||[]).map(r=>r.conversation_id));
    if(e){setError(e.message);return;}const ids=(members||[]).map(x=>x.conversation_id);if(!ids.length){setConversations([]);return;}
    // Hidden chats stay hidden in this user's inbox until they reopen the person’s profile and press Message.
    const {data:hiddenRows,error:hiddenError}=await supabase.from("conversation_hides").select("conversation_id").eq("user_id",user.id);
    if(hiddenError){setError(hiddenError.message);return;}
    const hiddenIds=new Set((hiddenRows||[]).map(x=>x.conversation_id));
    const {data:privateRows,error:privateError}=await supabase.from("private_chat_members").select("conversation_id").eq("user_id",user.id);
    if(privateError){setError(privateError.message);return;}
    const privateIds=new Set((privateRows||[]).map(x=>x.conversation_id));
    // Keep the two inboxes strictly separate. Hidden regular chats stay hidden,
    // while private chats remain visible in their dedicated inbox.
    const visibleIds=ids.filter(id=>privateUnlocked?privateIds.has(id):(!hiddenIds.has(id)&&!privateIds.has(id)));
    if(!visibleIds.length){setConversations([]);return;}
    const {data:cs,error:ce}=await supabase.from("conversations").select("*").in("id",visibleIds).order("created_at",{ascending:false});if(ce)setError(ce.message);
    const list=cs||[];const otherIds=[];
    for(const c of list){const {data:ms}=await supabase.from("conversation_members").select("user_id").eq("conversation_id",c.id);c.member_ids=(ms||[]).map(m=>m.user_id);otherIds.push(...c.member_ids.filter(id=>id!==user.id));}
    const unique=[...new Set(otherIds)];let pm={};if(unique.length){const {data:ps}=await supabase.from("profiles").select("id,full_name,avatar_url,username").in("id",unique);pm=Object.fromEntries((ps||[]).map(p=>[p.id,p]));}
    const [{data:readRows,error:readError},{data:messageRows,error:messageError}]=await Promise.all([
      supabase.from("conversation_reads").select("conversation_id,user_id,last_read_at").in("conversation_id",visibleIds),
      supabase.from("messages").select("conversation_id,sender_id,created_at,content").in("conversation_id",visibleIds).order("created_at",{ascending:false}).limit(5000)
    ]);
    if(readError)setError(readError.message);if(messageError)setError(messageError.message);
    const ownReadMap=Object.fromEntries((readRows||[]).filter(r=>r.user_id===user.id).map(r=>[r.conversation_id,r.last_read_at]));
    const unreadMap={},latestMessageMap={};
    (messageRows||[]).forEach(m=>{
      if(!latestMessageMap[m.conversation_id])latestMessageMap[m.conversation_id]=m;
      if(m.sender_id!==user.id){const last=ownReadMap[m.conversation_id];if(!last||new Date(m.created_at)>new Date(last))unreadMap[m.conversation_id]=(unreadMap[m.conversation_id]||0)+1;}
    });
    const readReceiptMap={};(readRows||[]).forEach(r=>{(readReceiptMap[r.conversation_id]??={})[r.user_id]=r.last_read_at;});
    const ordered=list.map(c=>{const latest=latestMessageMap[c.id];return {...c,unread_count:unreadMap[c.id]||0,latest_message_at:latest?.created_at||c.created_at,latest_message_preview:latest?.content||"",latest_message_sender:latest?.sender_id||null,read_receipts:readReceiptMap[c.id]||{},other_profile:pm[c.member_ids.find(id=>id!==user.id)]||null};});
    ordered.sort((a,b)=>new Date(b.latest_message_at)-new Date(a.latest_message_at));
    setConversations(ordered);
  },[user?.id,privateUnlocked]);

  useEffect(()=>{
    if(!authReady)return;
    loadProfile();loadSocial();loadConversations();
    const currentUserId=user?.id||"signed-out";
    if(postsLoadedUserRef.current!==currentUserId){
      postsLoadedUserRef.current=currentUserId;
      loadPosts({showLoading:true});
    }
  },[authReady,user?.id,loadProfile,loadPosts,loadSocial,loadConversations]);
  useEffect(()=>{if(user)loadConversations();},[privateUnlocked,user?.id,loadConversations]);
  useEffect(()=>{let live=true;setRestrictionChecked(false);setMyRestriction(null);if(!user)return;supabase.rpc("synmeet_my_restriction").then(({data,error:e})=>{if(!live)return;if(e){setError(e.message);}else setMyRestriction(data||null);setRestrictionChecked(true);});return()=>{live=false;};},[user?.id]);
  useEffect(()=>{if(posts.length)loadInteractions();},[posts,loadInteractions]);
  // Realtime presence: only the current user's accepted friends are shown as online.
  useEffect(()=>{
    if(!user){setOnlineUserIds(new Set());return;}
    const channel=supabase.channel("synmeet-presence",{config:{presence:{key:user.id}}});
    const sync=()=>{
      const state=channel.presenceState();
      const ids=new Set(Object.keys(state).filter(id=>id!==user.id));
      setOnlineUserIds(ids);
    };
    channel.on("presence",{event:"sync"},sync).subscribe(async status=>{
      if(status==="SUBSCRIBED"){await channel.track({user_id:user.id,online_at:new Date().toISOString()});sync();}
    });
    const onPageHide=()=>{channel.untrack();};
    window.addEventListener("pagehide",onPageHide);
    return()=>{window.removeEventListener("pagehide",onPageHide);channel.untrack();supabase.removeChannel(channel);setOnlineUserIds(new Set());};
  },[user?.id]);

  useEffect(()=>{
    if(!user)return;
    const channel=supabase.channel("synmeet-live-"+user.id)
      // Posts and Reels intentionally do not subscribe to live feed refreshes.
      // They load once at app start; a browser refresh fetches new content.
      .on("postgres_changes",{event:"*",schema:"public",table:"user_thoughts"},()=>loadSocial())
      .on("postgres_changes",{event:"*",schema:"public",table:"friend_requests",filter:`receiver_id=eq.${user.id}`},()=>loadSocial())
      .on("postgres_changes",{event:"INSERT",schema:"public",table:"notifications",filter:`user_id=eq.${user.id}`},payload=>{playPublishSound();loadSocial();if(payload.new?.kind==="account_restricted"){supabase.rpc("synmeet_my_restriction").then(({data})=>setMyRestriction(data||null));}})
      .on("postgres_changes",{event:"*",schema:"public",table:"messages"},payload=>{loadConversations();const conversationId=payload.new?.conversation_id||payload.old?.conversation_id;if(activeConversation===conversationId)loadMessages(activeConversation);})
      .on("postgres_changes",{event:"*",schema:"public",table:"conversation_reads"},payload=>{const changed=payload.new||payload.old;if(changed?.user_id&&changed.user_id!==user.id){loadConversations();if(activeConversation===changed.conversation_id)loadMessages(activeConversation);}})
      .subscribe();
    return()=>{supabase.removeChannel(channel);};
  },[user?.id,activeConversation,loadSocial,loadConversations]);

  useEffect(()=>{
    if(page!=="Home")return;
    const onHomeScroll=()=>{
      const doc=document.documentElement;
      if(!homeFeedLoadLock.current&&window.innerHeight+window.scrollY>=doc.scrollHeight-850){
        homeFeedLoadLock.current=true;
        setFeedRounds(v=>v+1);
        window.setTimeout(()=>{homeFeedLoadLock.current=false;},700);
      }
    };
    window.addEventListener("scroll",onHomeScroll,{passive:true});
    return()=>window.removeEventListener("scroll",onHomeScroll);
  },[page]);

  useEffect(()=>{if(page!=="Reels"||!selectedReelId)return;const timer=window.setTimeout(()=>{const box=reelsFeedRef.current;const target=box?.querySelector(`[data-reel-id="${selectedReelId}"]`);if(box&&target)box.scrollTop+=target.getBoundingClientRect().top-box.getBoundingClientRect().top;},80);return()=>window.clearTimeout(timer);},[page,selectedReelId,reels.length]);
  useEffect(()=>{if(page!=="Home"||!pendingPostId)return;const timer=window.setTimeout(()=>{const target=document.querySelector(`[data-post-id="${pendingPostId}"]`);if(target){target.scrollIntoView({behavior:"smooth",block:"center"});target.classList.add("notification-target-highlight");window.setTimeout(()=>target.classList.remove("notification-target-highlight"),2200);}setPendingPostId(null);},180);return()=>window.clearTimeout(timer);},[page,pendingPostId,posts.length]);
  const go=name=>{if(name!=="Messages"&&privateUnlocked)setPrivateUnlocked(false);setPage(name);setMenuOpen(false);};
  const openReel=(id)=>{setSelectedReelId(id);go("Reels");};
  const openPostVideo=(post,src)=>{setSelectedPostVideo({...post,video_url:src});setSelectedReelId(null);go("Reels");};
  useEffect(()=>{if(page==="Reels"&&selectedPostVideo){const t=window.setTimeout(()=>{if(reelsFeedRef.current)reelsFeedRef.current.scrollTop=0;},80);return()=>window.clearTimeout(t);}},[page,selectedPostVideo?.id]);
  const openAuth=mode=>{setAuthMode(mode);setAuthError("");setAuthMessage("");setAuthOpen(true);};
  const authSubmit=async e=>{e.preventDefault();setAuthBusy(true);setAuthError("");setAuthMessage("");try{
    if(authMode==="signup"){const {data,error:e2}=await supabase.auth.signUp({email:email.trim(),password,options:{data:{full_name:authName.trim()}}});if(e2)throw e2;if(data.session){setAuthOpen(false);setAddAccountFlow(false);}else setAuthMessage("Account created. Check your email to confirm.");}
    else{const {error:e2}=await supabase.auth.signInWithPassword({email:email.trim(),password});if(e2)throw e2;setAuthOpen(false);setAddAccountFlow(false);}setPassword("");
  }catch(e2){setAuthError(/invalid login credentials|invalid password/i.test(e2.message)?"Wrong password or email. Please try again.":e2.message);}finally{setAuthBusy(false);}};
  const logout=async()=>{const {error:e}=await supabase.auth.signOut();if(e)setError(e.message);else go("Home");};
  const adminLoadUsers=async()=>{if(!isSynMeetAdmin)return;setAdminBusy(true);const {data,error:e}=await supabase.rpc("synmeet_admin_list_users");setAdminBusy(false);if(e){setError(e.message);return;}setAdminUsers(Array.isArray(data)?data:[]);go("AdminPanel");};
  const adminOpenUser=async person=>{if(!isSynMeetAdmin)return;setAdminTarget(person);setAdminDetails(null);setAdminExpandedFriendId(null);go("AdminUser");setAdminBusy(true);const {data,error:e}=await supabase.rpc("synmeet_admin_user_details",{target_user:person.id});setAdminBusy(false);if(e){setError(e.message);return;}setAdminDetails(data||{friends:[]});};
  const adminCall=async(name,args)=>{if(!isSynMeetAdmin)return null;setAdminBusy(true);const {data,error:e}=await supabase.rpc(name,args);setAdminBusy(false);if(e){setError(e.message);return null;}return data;};
  const adminVerify=async()=>{if(!adminTarget)return;const result=await adminCall("synmeet_admin_set_verified",{target_user:adminTarget.id,verified_value:true});if(result!==null){setAdminUsers(v=>v.map(x=>x.id===adminTarget.id?{...x,is_verified:true}:x));setAdminTarget(v=>({...v,is_verified:true}));setPublishToast("Verified badge added and account notified.");}};
  const adminUndoVerify=async()=>{if(!adminTarget)return;const result=await adminCall("synmeet_admin_set_verified",{target_user:adminTarget.id,verified_value:false});if(result!==null){setAdminUsers(v=>v.map(x=>x.id===adminTarget.id?{...x,is_verified:false}:x));setAdminTarget(v=>({...v,is_verified:false}));setPublishToast("Verified badge removed and account notified.");}};
  const adminRestrict=async()=>{if(!adminTarget||!window.confirm("Restrict this account? The user will be signed out and will need to request review."))return;const result=await adminCall("synmeet_admin_restrict_account",{target_user:adminTarget.id});if(result!==null){setAdminUsers(v=>v.map(x=>x.id===adminTarget.id?{...x,is_restricted:true}:x));setAdminTarget(v=>({...v,is_restricted:true}));setPublishToast("Account restricted.");}};
  const adminUnrestrict=async()=>{if(!adminTarget)return;const result=await adminCall("synmeet_admin_unrestrict_account",{target_user:adminTarget.id});if(result!==null){setAdminUsers(v=>v.map(x=>x.id===adminTarget.id?{...x,is_restricted:false}:x));setAdminTarget(v=>({...v,is_restricted:false}));setPublishToast("Account unrestricted.");}};
  const adminSubmitReport=async()=>{if(!adminTarget)return;const result=await adminCall("synmeet_admin_report_account",{target_user:adminTarget.id,report_reason:adminReportReason});if(result!==null){setPublishToast("Report sent and account notified.");go("AdminUser");}};
  const requestUnrestrict=async()=>{setAdminBusy(true);const {error:e}=await supabase.rpc("synmeet_request_unrestrict");setAdminBusy(false);if(e)setError(e.message);else{setPublishToast("Your request has been sent to SynMeet Admin.");setMyRestriction(v=>({...v,request_pending:true}));}};


  const uploadMedia=async(bucket,file)=>{if(!user||!file)throw new Error("Sign in first.");const path=`${user.id}/${Date.now()}-${crypto.randomUUID()}.${(file.name.split(".").pop()||"bin").toLowerCase()}`;const {error:e}=await supabase.storage.from(bucket).upload(path,file,{contentType:file.type,upsert:false});if(e)throw e;return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;};
  const notify=async(to,kind,message,entityId=null)=>{if(!user||!to||to===user.id)return;const {error:e}=await supabase.from("notifications").insert({user_id:to,actor_id:user.id,kind,message,entity_id:entityId});if(e)console.warn("Notification:",e.message);};
  const notifyPublished=async(kind,entityId)=>{
    if(!user)return;
    const message=kind==="published_reel"?"Your Reel is published. Tap to view.":"Your post is published. Tap to view.";
    const {error:e}=await supabase.from("notifications").insert({user_id:user.id,actor_id:user.id,kind,message,entity_id:entityId,is_read:false});
    if(e)console.warn("Published notification:",e.message);
  };

  // Notify accepted friends for friends-only posts; public posts also notify followers.
  const notifyAudience=async(kind,message,entityId,audience="public")=>{
    if(!user||audience==="private")return;
    const [fr,followers]=await Promise.all([
      supabase.from("friend_requests").select("sender_id,receiver_id").eq("status","accepted").or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`),
      audience==="public"?supabase.from("follows").select("follower_id").eq("following_id",user.id):Promise.resolve({data:[],error:null})
    ]);
    if(fr.error){setError(fr.error.message);return;}
    if(followers.error){setError(followers.error.message);return;}
    const recipients=new Set();
    (fr.data||[]).forEach(f=>{
      const other=f.sender_id===user.id?f.receiver_id:f.sender_id;
      if(other&&other!==user.id)recipients.add(other);
    });
    (followers.data||[]).forEach(f=>{if(f.follower_id&&f.follower_id!==user.id)recipients.add(f.follower_id);});
    if(!recipients.size)return;
    const rows=[...recipients].map(id=>({user_id:id,actor_id:user.id,kind,message,entity_id:entityId}));
    const {error:ne}=await supabase.from("notifications").insert(rows);
    if(ne){console.warn("Content notification failed:",ne.message);setError(`Post published, but notification could not be sent: ${ne.message}`);}
  };

  const applyImageFilter=async file=>{
    if(!file.type.startsWith("image/")||postFilter==="none")return file;
    const image=await new Promise((resolve,reject)=>{const img=new Image();const url=URL.createObjectURL(file);img.onload=()=>{URL.revokeObjectURL(url);resolve(img);};img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Could not process this image."));};img.src=url;});
    const canvas=document.createElement("canvas");canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    const ctx=canvas.getContext("2d");ctx.filter=filterCss[postFilter]||"none";ctx.drawImage(image,0,0);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,file.type==="image/png"?"image/png":"image/jpeg",.92));
    if(!blob)throw new Error("Image filter could not be applied.");
    const ext=file.type==="image/png"?"png":"jpg";return new File([blob],file.name.replace(/\.[^.]+$/,"")+`-${postFilter}.${ext}`,{type:blob.type,lastModified:Date.now()});
  };

  const updatePostText=value=>{setPostText(value);const caret=postTextarea.current?.selectionStart??value.length;const before=value.slice(0,caret);const match=before.match(/(?:^|\\s)@([a-zA-Z0-9_.]{0,30})$/);setMentionQuery(match?match[1]:null);};
  const insertMention=friendId=>{const fp=friendProfiles[friendId]||{};const tag=`@${fp.username||fp.full_name?.replace(/\\s+/g,"_")||"friend"}`;const caret=postTextarea.current?.selectionStart??postText.length;const before=postText.slice(0,caret).replace(/(?:^|\\s)@[a-zA-Z0-9_.]{0,30}$/,(m)=>m.startsWith(" ")?" ":"");const after=postText.slice(caret);const next=`${before}${before&&!/\\s$/.test(before)?" ":""}${tag} ${after}`;setPostText(next);setMentionQuery(null);requestAnimationFrame(()=>{postTextarea.current?.focus();postTextarea.current?.setSelectionRange(next.length-after.length,next.length-after.length);});};
  const publish=async e=>{
    e.preventDefault();
    if(!user){openAuth("login");return;}
    if(!postText.trim()&&!postFiles.length)return;
    setPosting(true);setError("");
    try{
      const urls=[];
      for(const f of postFiles)urls.push(await uploadMedia("posts",await applyImageFilter(f)));
      const videoFile=postFiles.find(f=>f.type.startsWith("video/"));
      const payload={user_id:user.id,content:postText.trim(),image_url:urls[0]||null,media_urls:urls,feeling:feeling||null,audience,post_type:videoFile?"video":"post",text_background:textBackground,text_font:textFont};
      const {data,error:e2}=await supabase.from("posts").insert(payload).select("id").single();
      if(e2)throw e2;
      await notifyPublished("published_post",data.id);
      await notifyAudience("new_post",`${displayName} shared a new ${videoFile?"video":"post"}.`,data.id,audience);
      const mentionedIds=[...new Set(myFriends.map(f=>f.sender_id===user.id?f.receiver_id:f.sender_id).filter(id=>{const fp=friendProfiles[id]||{};const handles=[fp.username,fp.full_name?.replace(/\\s+/g,"_")].filter(Boolean);return handles.some(handle=>postText.toLowerCase().includes(`@${String(handle).toLowerCase()}`));}))];
      if(mentionedIds.length){const mentionRows=mentionedIds.map(id=>({user_id:id,actor_id:user.id,kind:"mention_post",message:`${displayName} mentioned you in their post.`,entity_id:data.id,is_read:false}));const {error:mentionError}=await supabase.from("notifications").insert(mentionRows);if(mentionError)console.warn("Mention notifications:",mentionError.message);}
      playPublishSound();setPublishToast(videoFile?"Your Reel is published!":"Your post is published!");window.setTimeout(()=>setPublishToast(""),3800);
      setPostText("");setMentionQuery(null);setPostFiles([]);setFeeling("");setPostFilter("none");setTextBackground("plain");setTextFont("default");setComposerOpen(false);
      await Promise.all([loadPosts(),loadSocial()]);
    }catch(e2){setError(e2.message);}finally{setPosting(false);}
  };
  const editPost=async(id,content)=>{const {error:e}=await supabase.from("posts").update({content}).eq("id",id).eq("user_id",user.id);if(e)setError(e.message);else loadPosts();};
  const deletePost=async id=>{if(!confirm("Delete this post?"))return;const {error:e}=await supabase.from("posts").delete().eq("id",id).eq("user_id",user.id);if(e)setError(e.message);else loadPosts();};
  const deleteReel=async id=>{if(!user||!confirm("Delete this Reel? This cannot be undone."))return;const {error:e}=await supabase.from("reels").delete().eq("id",id).eq("user_id",user.id);if(e){setError(e.message);return;}setReels(v=>v.filter(r=>r.id!==id));setSelectedUserReels(v=>v.filter(r=>r.id!==id));setDashboard(v=>v.filter(r=>r.id!==id));};
  const react=async(postId,reaction)=>{if(!user){openAuth("login");return;}const old=reactions[postId];const {error:e}=old===reaction?await supabase.from("post_reactions").delete().eq("post_id",postId).eq("user_id",user.id):await supabase.from("post_reactions").upsert({post_id:postId,user_id:user.id,reaction},{onConflict:"post_id,user_id"});if(e)setError(e.message);else{if(old!==reaction){const {data:owner}=await supabase.from("posts").select("user_id").eq("id",postId).maybeSingle();if(owner?.user_id)await notify(owner.user_id,"liked_post",`${displayName} liked your post.`,postId);}loadInteractions();}};
  const comment=async(postId,content,parentId=null)=>{if(!user){openAuth("login");return;}const {error:e}=await supabase.from("comments").insert({post_id:postId,user_id:user.id,content,parent_id:parentId});if(e)setError(e.message);else{const {data:owner}=await supabase.from("posts").select("user_id").eq("id",postId).maybeSingle();if(owner?.user_id)await notify(owner.user_id,"commented_post",`${displayName} commented on your post.`,postId);loadInteractions();}};
  const editComment=async(id,content)=>{if(!user||!content.trim())return;const {error:e}=await supabase.from("comments").update({content:content.trim(),updated_at:new Date().toISOString()}).eq("id",id).eq("user_id",user.id);if(e)setError(e.message);else loadInteractions();};
  const deleteComment=async id=>{if(!user)return;const {error:e}=await supabase.from("comments").delete().eq("id",id).eq("user_id",user.id);if(e)setError(e.message);else loadInteractions();};
  const savePost=async id=>{
    if(!user){openAuth("login");return;}

    // Update the UI immediately. If the user clicks again while the request is
    // running, keep the latest desired state and apply it after the current call.
    const currentlyWanted=savingPostTargetsRef.current.has(id)
      ? savingPostTargetsRef.current.get(id)
      : savedIds.includes(id);
    const nextWanted=!currentlyWanted;
    savingPostTargetsRef.current.set(id,nextWanted);
    setSavedIds(v=>nextWanted?(v.includes(id)?v:[...v,id]):v.filter(x=>x!==id));

    if(savingPostIdsRef.current.has(id))return;
    savingPostIdsRef.current.add(id);
    let confirmed=savedIds.includes(id);
    try{
      while(savingPostTargetsRef.current.has(id)){
        const wanted=savingPostTargetsRef.current.get(id);
        // Persist directly; do not wait for a SELECT/refresh before updating the UI.
        const result=wanted
          ?await supabase.from("saved_posts").upsert(
              {user_id:user.id,post_id:id},
              {onConflict:"post_id,user_id",ignoreDuplicates:true}
            )
          :await supabase.from("saved_posts").delete()
              .eq("user_id",user.id).eq("post_id",id);
        if(result.error)throw result.error;
        confirmed=wanted;

        // A second click may have changed the target while Supabase was working.
        if(savingPostTargetsRef.current.get(id)===wanted){
          savingPostTargetsRef.current.delete(id);
        }
      }
    }catch(e){
      savingPostTargetsRef.current.delete(id);
      setSavedIds(v=>confirmed?(v.includes(id)?v:[...v,id]):v.filter(x=>x!==id));
      setError(e.message||"Could not update saved post.");
    }finally{
      savingPostIdsRef.current.delete(id);
    }
  };
  const saveReel=async id=>{if(!user){openAuth("login");return;}const saved=savedReelIds.includes(id);const result=saved?await supabase.from("saved_reels").delete().eq("user_id",user.id).eq("reel_id",id):await supabase.from("saved_reels").insert({user_id:user.id,reel_id:id});if(result.error)setError(result.error.message);else setSavedReelIds(v=>saved?v.filter(x=>x!==id):[...v,id]);};
  const openShare=(kind,item)=>{if(!user){openAuth("login");return;}const url=`${location.origin}${location.pathname}?${kind}=${item.id}`;setShareTarget({kind,item,url});setShareRecipients([]);};
  const sharePost=post=>openShare("post",post);
  const toggleShareRecipient=id=>setShareRecipients(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);
  const sendSharedContent=async()=>{
    if(!shareTarget||!shareRecipients.length||shareSending)return;
    setShareSending(true);
    try{
      const label=shareTarget.kind==="reel"?"Reel":"post";
      const content=`[[synmeet-share:${shareTarget.kind}:${shareTarget.item.id}]]`;
      for(const recipientId of shareRecipients){
        const {data:conversationId,error:conversationError}=await supabase.rpc("synmeet_get_direct_conversation",{other_user:recipientId});
        if(conversationError)throw conversationError;
        const {error:messageError}=await supabase.from("messages").insert({conversation_id:conversationId,sender_id:user.id,content});
        if(messageError)throw messageError;
        await notify(recipientId,`shared_${shareTarget.kind}`,`${displayName} shared a ${label} with you.`,shareTarget.item.id);
      }
      setShareTarget(null);setShareRecipients([]);setPublishToast(`${label[0].toUpperCase()+label.slice(1)} sent successfully!`);window.setTimeout(()=>setPublishToast(""),3500);
    }catch(e){setError(`Could not send share: ${e.message}`);}finally{setShareSending(false);}
  };

  const searchPeople=async()=>{if(!search.trim())return;const {data,error:e}=await supabase.from("profiles").select("id,full_name,username,avatar_url,is_verified,bio").or(`full_name.ilike.%${search.trim()}%,username.ilike.%${search.trim()}%`).neq("id",user?.id||"00000000-0000-0000-0000-000000000000").limit(30);if(e)setError(e.message);else setPeople(data||[]);go("Explore");};
  const openUserProfile=async id=>{
    if(!id)return;
    if(id===user?.id){go("Profile");return;}
    setError("");
    let isBlocked=false;if(user?.id){const {data:blocked,error:blockError}=await supabase.rpc("synmeet_check_blocked_with",{p_other:id});if(blockError){setError(blockError.message);return;}isBlocked=!!blocked;}
    setProfileBlockedByThem(isBlocked && !blockedUsers.some(x=>x.blocked_id===id));
    if(isBlocked){setSelectedUser({id,full_name:"SynMeet user",_blocked:true});setSelectedUserPosts([]);setSelectedUserReels([]);setSelectedRelationship(null);setSelectedCounts({friends:0,followers:0,following:0});go("UserProfile");return;}
    const {data:person,error:pe}=await supabase.from("profiles").select("id,full_name,username,bio,hobby,public_email,address,school,company,hometown,avatar_url,cover_url,is_verified,is_private,is_locked").eq("id",id).maybeSingle();
    if(pe){setError(pe.message);return;}
    if(!person){setError("This profile is unavailable or private.");return;}
    setSelectedUser(person);
    const [uf,ufl,ufg]=await Promise.all([
      supabase.from("friend_requests").select("id",{count:"exact",head:true}).eq("status","accepted").or(`sender_id.eq.${id},receiver_id.eq.${id}`),
      supabase.from("follows").select("follower_id",{count:"exact",head:true}).eq("following_id",id),
      supabase.from("follows").select("following_id",{count:"exact",head:true}).eq("follower_id",id)
    ]);
    setSelectedCounts({friends:uf.count||0,followers:ufl.count||0,following:ufg.count||0});
    if(person.is_locked && !isFriend(id)){setSelectedUserPosts([]);setSelectedUserReels([]);setSelectedRelationship(null);go("UserProfile");return;}
    const [postsResult,reelsResult]=await Promise.all([
      supabase.from("posts").select("*").eq("user_id",id).order("created_at",{ascending:false}).limit(50),
      supabase.from("reels").select("*").eq("user_id",id).order("created_at",{ascending:false}).limit(50)
    ]);
    if(postsResult.error)setError(postsResult.error.message);
    if(reelsResult.error)setError(reelsResult.error.message);
    setSelectedUserPosts(postsResult.data||[]);
    setSelectedUserReels(reelsResult.data||[]);
    if(user){
      const {data:rels,error:re}=await supabase.from("friend_requests").select("*").or(`and(sender_id.eq.${user.id},receiver_id.eq.${id}),and(sender_id.eq.${id},receiver_id.eq.${user.id})`).order("created_at",{ascending:false}).limit(1);
      if(re)setError(re.message);
      setSelectedRelationship(rels?.[0]||null);
    }else setSelectedRelationship(null);
    go("UserProfile");
  };
  const sendFriendRequest=async id=>{
    if(!user){openAuth("login");return;}
    if(id===user.id)return;
    const {data:existing,error:findError}=await supabase.from("friend_requests").select("*").or(`and(sender_id.eq.${user.id},receiver_id.eq.${id}),and(sender_id.eq.${id},receiver_id.eq.${user.id})`).order("created_at",{ascending:false}).limit(1);
    if(findError){setError(findError.message);return;}
    const relation=existing?.[0];
    if(relation?.status==="accepted"){setSelectedRelationship(relation);return;}
    if(relation?.status==="pending"&&relation.sender_id===id){
      const {data,error:e}=await supabase.from("friend_requests").update({status:"accepted",updated_at:new Date().toISOString()}).eq("id",relation.id).select().single();
      if(e)setError(e.message);else{setSelectedRelationship(data);await notify(id,"friend_accepted",`${displayName} accepted your friend request.`);await loadSocial();}
      return;
    }
    if(relation?.status==="pending"&&relation.sender_id===user.id){setSelectedRelationship(relation);return;}
    let result;
    if(relation) result=await supabase.from("friend_requests").update({sender_id:user.id,receiver_id:id,status:"pending",updated_at:new Date().toISOString()}).eq("id",relation.id).select().single();
    else result=await supabase.from("friend_requests").insert({sender_id:user.id,receiver_id:id,status:"pending"}).select().single();
    if(result.error){setError(result.error.message);return;}
    setSelectedRelationship(result.data);
    await notify(id,"friend_request",`${displayName} sent you a friend request.`);
    await loadSocial();
  };
  const answerRequest=async(id,status)=>{const {data,error:e}=await supabase.from("friend_requests").update({status,updated_at:new Date().toISOString()}).eq("id",id).select().single();if(e)setError(e.message);else{setSelectedRelationship(data);if(status==="accepted")await notify(data.sender_id,"friend_accepted",`${displayName} accepted your friend request.`);await loadSocial();}};
  const follow=async id=>{if(!user){openAuth("login");return;}const yes=following.includes(id);const r=yes?await supabase.from("follows").delete().eq("follower_id",user.id).eq("following_id",id):await supabase.from("follows").insert({follower_id:user.id,following_id:id});if(r.error)setError(r.error.message);else loadSocial();};
  const removeFriend=async relation=>{
    if(!relation||!user)return;
    if(!window.confirm("Remove this person from your friends?"))return;
    const {error:e}=await supabase.from("friend_requests").delete().eq("id",relation.id).eq("status","accepted");
    if(e){setError(e.message);return;}
    setFriends(v=>v.filter(x=>x.id!==relation.id));
    await loadSocial();
  };
  const block=async id=>{
    if(!user){openAuth("login");return;}
    if(blockedUsers.some(x=>x.blocked_id===id))return;
    const {error:e}=await supabase.from("user_blocks").insert({blocker_id:user.id,blocked_id:id});
    if(e){setError(e.message);return;}
    const relation=myFriends.find(f=>f.sender_id===id||f.receiver_id===id);
    if(relation){const {error:re}=await supabase.from("friend_requests").delete().eq("id",relation.id);if(re)setError(re.message);}
    setBlockedUsers(v=>[...v,{blocked_id:id}]);
    await loadSocial();await loadConversations();
  };
  const unblock=async id=>{const {error:e}=await supabase.from("user_blocks").delete().eq("blocker_id",user.id).eq("blocked_id",id);if(e)setError(e.message);else{setBlockedUsers(v=>v.filter(x=>x.blocked_id!==id));await loadConversations();if(selectedUser?.id===id)openUserProfile(id);}};
  const acceptPolicy=async()=>{setPolicyBusy(true);const {data,error:e}=await supabase.from("profiles").update({policy_accepted_at:new Date().toISOString()}).eq("id",user.id).select().single();if(e)setError(e.message);else{setProfile(data);setPolicyOpen(false);}setPolicyBusy(false);};
  const installApp=async()=>{if(installPrompt){installPrompt.prompt();await installPrompt.userChoice;setInstallPrompt(null);}else setError("To install: open browser menu and choose Install app / Add to Home screen.");};
  const loadDashboard=async()=>{if(!user)return;const [p,r]=await Promise.all([supabase.from("posts").select("id,content,created_at,view_count,post_type").eq("user_id",user.id),supabase.from("reels").select("id,caption,created_at,view_count").eq("user_id",user.id)]);if(p.error||r.error)setError(p.error?.message||r.error?.message);setDashboard([...(p.data||[]).map(x=>({...x,kind:"Post"})),...(r.data||[]).map(x=>({...x,content:x.caption,kind:"Reel"}))].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)));go("Dashboard");};
  const openHighlight=story=>{
    if(!story)return;
    const idx=stories.findIndex(x=>x.id===story.id);
    if(idx>=0){openStory(idx);return;}
    const next=[...stories,story];setStories(next);setStoryReaction("");setActiveStoryIndex(next.length-1);
  };
  const addHighlight=async story=>{const {error:e}=await supabase.from("story_highlights").insert({user_id:user.id,story_id:story.id,title:"Highlight"});if(e)setError(e.message);else{setHighlightPicker(false);const {data}=await supabase.from("story_highlights").select("*,stories(*)").eq("user_id",user.id);setHighlightRows(data||[]);}};
  const hideConversation=async id=>{const {error:e}=await supabase.rpc("synmeet_hide_conversation",{cid:id});if(e)setError(e.message);else{setConversations(v=>v.filter(c=>c.id!==id));if(activeConversation===id){setActiveConversation(null);setMessages([]);}}};
  const toggleChatMute=async id=>{const muted=mutedConversationIds.includes(id);const result=muted?await supabase.from("conversation_mutes").delete().eq("conversation_id",id).eq("user_id",user.id):await supabase.from("conversation_mutes").insert({conversation_id:id,user_id:user.id});if(result.error)setError(result.error.message);else setMutedConversationIds(v=>muted?v.filter(x=>x!==id):[...v,id]);setChatAction(null);};
  const openSharedMessage=async content=>{const match=content.match(/^\[\[synmeet-share:(post|reel):([^\]]+)\]\]$/);if(!match)return;const [,kind,id]=match;if(kind==="post"){const {data,error:e}=await supabase.from("posts").select("*").eq("id",id).maybeSingle();if(e||!data){setError(e?.message||"This post is unavailable.");return;}const {data:blocked}=await supabase.rpc("synmeet_check_blocked_with",{p_other:data.user_id});if(blocked){setError("This content is unavailable.");return;}setPendingPostId(id);go("Home");}else{const {data,error:e}=await supabase.from("reels").select("id,user_id").eq("id",id).maybeSingle();if(e||!data){setError(e?.message||"This Reel is unavailable.");return;}const {data:blocked}=await supabase.rpc("synmeet_check_blocked_with",{p_other:data.user_id});if(blocked){setError("This content is unavailable.");return;}openReel(id);}};
  const sendChatVideo=async file=>{if(!file||!activeConversation||!user)return;if(!file.type.startsWith("video/")){setError("Choose a video file.");return;}if(file.size>50*1024*1024){setError("Video must be 50 MB or smaller.");return;}try{const url=await uploadMedia("posts",file);const {error:e}=await supabase.from("messages").insert({conversation_id:activeConversation,sender_id:user.id,content:`[[synmeet-video]]${url}`});if(e)throw e;await loadMessages(activeConversation);}catch(err){setError(`Could not send video: ${err.message}`);}};

  const saveProfile=async e=>{e.preventDefault();const clean=username.trim().replace(/^@/,"").toLowerCase();if(clean&&!/^[a-z0-9_]{3,20}$/.test(clean)){setError("Username must be 3–20 letters, numbers or underscores.");return;}const {data,error:e2}=await supabase.from("profiles").upsert({id:user.id,full_name:profileName.trim(),username:clean||null,bio:bio.trim(),hobby:hobby.trim(),public_email:publicEmail.trim(),address:address.trim(),school:school.trim(),company:company.trim(),hometown:hometown.trim(),language,is_private:privacy},{onConflict:"id"}).select().single();if(e2)setError(e2.message);else{setProfile(data);setProfileEdit(false);}}
  const uploadProfile=async(kind,file)=>{if(!file||!user)return;try{const bucket=kind==="avatar"?"avatars":"covers",col=kind==="avatar"?"avatar_url":"cover_url",pathCol=kind==="avatar"?"avatar_path":"cover_path";const url=await uploadMedia(bucket,file);const path=url.split(`/${bucket}/`)[1];const {data,error:e}=await supabase.from("profiles").upsert({id:user.id,[col]:url,[pathCol]:path},{onConflict:"id"}).select().single();if(e)throw e;setProfile(data);}catch(e){setError(e.message);}};

  const addPostToStory=async post=>{
    if(!user){openAuth("login");return;}
    const media=post.media_urls?.[0]||post.image_url||post.video_url||null;
    const video=post.post_type==="video"||post.video_url===media||(media&&/\.(mp4|webm|mov|m4v)(\?|$)/i.test(media));
    const {error:e}=await supabase.from("stories").insert({user_id:user.id,media_url:media,media_type:media?(video?"video":"image"):"text",text_content:post.content||post.caption||"",text_background:post.text_background||"plain",expires_at:new Date(Date.now()+24*60*60*1000).toISOString()});
    if(e)setError(e.message);else{setError("Added to your story for 24 hours.");loadSocial();}
  };
  const deleteStory=async story=>{if(!user||story.user_id!==user.id)return;const {error:e}=await supabase.from("stories").delete().eq("id",story.id).eq("user_id",user.id);if(e){setError(e.message);return;}setActiveStoryIndex(null);await loadSocial();};
  const reactToStory=async(story,reaction)=>{
    if(!user){openAuth("login");return;}
    const {error:e}=await supabase.from("story_reactions").upsert({story_id:story.id,user_id:user.id,reaction},{onConflict:"story_id,user_id"});
    if(e){setError(e.message);return;}
    setStoryReaction(reaction);
  };
  const playPublishSound=()=>{try{const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;const ctx=new Ctx();const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type="sine";osc.frequency.setValueAtTime(740,ctx.currentTime);osc.frequency.setValueAtTime(980,ctx.currentTime+.11);gain.gain.setValueAtTime(.0001,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.12,ctx.currentTime+.025);gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.28);osc.connect(gain);gain.connect(ctx.destination);ctx.resume?.();osc.start();osc.stop(ctx.currentTime+.3);osc.onended=()=>ctx.close();}catch{}};
  const addStory=async(file=storyFile)=>{if(!user){openAuth("login");return;}if(!file&&!storyText.trim()){setError("Write something or choose a photo/video for your story.");return;}setStoryPosting(true);try{let url=null,type="text";if(file){url=await uploadMedia("stories",file);type=file.type.startsWith("video/")?"video":"image";}const payload={user_id:user.id,media_url:url,media_type:type,text_content:storyText.trim()||null,text_background:storyBackground,expires_at:new Date(Date.now()+24*60*60*1000).toISOString()};const {data,error:e}=await supabase.from("stories").insert(payload).select("id").single();if(e)throw e;await notifyAudience("new_story",`${displayName} shared a new story.`,data.id,"public");setStoryComposerOpen(false);setStoryText("");setStoryFile(null);playPublishSound();setPublishToast("Your story is published!");window.setTimeout(()=>setPublishToast(""),3800);await loadSocial();}catch(e){setError(e.message);}finally{setStoryPosting(false);}};
  const openReelComposer=()=>{if(!user){openAuth("login");return;}setActiveConversation(null);setMessages([]);setReelFile(null);setReelCaption("");setReelCaptionFont("default");setAddMenuOpen(false);setMenuOpen(false);setPage("ReelComposer");};
  const addReel=async()=>{
    if(!user){openAuth("login");return;}
    if(!reelFile){setError("Choose a video for your Reel first.");return;}
    if(!reelFile.type.startsWith("video/")){setError("Please select a video file for your Reel.");return;}
    setReelPublishing(true);setError("");
    try{
      const url=await uploadMedia("reels",reelFile);
      const {data,error:e}=await supabase.from("reels").insert({user_id:user.id,video_url:url,caption:reelCaption.trim()}).select("id").single();
      if(e)throw e;
      await notifyPublished("published_reel",data.id);
      await notifyAudience("new_reel",`${displayName} shared a new Reel.`,data.id,"public");
      playPublishSound();setPublishToast("Your Reel is published!");window.setTimeout(()=>setPublishToast(""),3800);
      setReelFile(null);setReelCaption("");setReelCaptionFont("default");await loadSocial();setPage("Reels");
    }catch(e){setError(e.message);}finally{setReelPublishing(false);}
  };

  // Realtime typing indicator uses Supabase Broadcast; no database table is required.
  useEffect(()=>{
    if(!user?.id||!activeConversation){setFriendIsTyping(false);return;}
    let alive=true;
    const channel=supabase.channel(`synmeet-typing-${activeConversation}`,{config:{broadcast:{self:false}}})
      .on("broadcast",{event:"typing"},({payload})=>{if(!alive||payload?.user_id===user.id)return;setFriendIsTyping(!!payload?.typing);});
    channel.subscribe();
    typingChannelRef.current=channel;
    return()=>{alive=false;setFriendIsTyping(false);if(typingStopTimerRef.current)window.clearTimeout(typingStopTimerRef.current);typingChannelRef.current=null;supabase.removeChannel(channel);};
  },[user?.id,activeConversation]);
  const broadcastTyping=typing=>{const channel=typingChannelRef.current;if(channel)channel.send({type:"broadcast",event:"typing",payload:{user_id:user?.id,typing}});};
  const handleMessageTyping=value=>{setMessageText(value);broadcastTyping(!!value.trim());if(typingStopTimerRef.current)window.clearTimeout(typingStopTimerRef.current);if(value.trim())typingStopTimerRef.current=window.setTimeout(()=>broadcastTyping(false),1800);};
  const playMessageSound=()=>{try{const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return;const ctx=new AudioCtx();const oscillator=ctx.createOscillator();const gain=ctx.createGain();oscillator.type="sine";oscillator.frequency.setValueAtTime(740,ctx.currentTime);oscillator.frequency.exponentialRampToValueAtTime(520,ctx.currentTime+0.09);gain.gain.setValueAtTime(0.0001,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(0.055,ctx.currentTime+0.012);gain.gain.exponentialRampToValueAtTime(0.0001,ctx.currentTime+0.13);oscillator.connect(gain);gain.connect(ctx.destination);oscillator.start();oscillator.stop(ctx.currentTime+0.14);oscillator.onended=()=>ctx.close();}catch{}};

  const markConversationRead=async conversationId=>{if(!user||!conversationId)return;const now=new Date().toISOString();const {error:e}=await supabase.from("conversation_reads").upsert({conversation_id:conversationId,user_id:user.id,last_read_at:now},{onConflict:"conversation_id,user_id"});if(e){setError(e.message);return;}setConversations(prev=>prev.map(c=>c.id===conversationId?{...c,unread_count:0}:c));};
  const saveThought=async()=>{if(!user)return;setThoughtSaving(true);const text=thoughtText.trim().slice(0,100);const payload={user_id:user.id,thought_text:text,background_color:thoughtColor,updated_at:new Date().toISOString()};const {error:e}=await supabase.from("user_thoughts").upsert(payload,{onConflict:"user_id"});setThoughtSaving(false);if(e){setError(e.message);return;}setThoughts(old=>[...old.filter(x=>x.user_id!==user.id),payload]);go("Profile");};
  useEffect(()=>{if(!user?.id)return;const expire=async()=>{const cutoff=new Date(Date.now()-10*60*60*1000).toISOString();const {error:e}=await supabase.from("user_thoughts").delete().eq("user_id",user.id).lt("updated_at",cutoff);if(e)setError(e.message);setThoughts(v=>v.filter(x=>Date.now()-new Date(x.updated_at).getTime()<10*60*60*1000));};const timer=window.setInterval(expire,60000);return()=>window.clearInterval(timer);},[user?.id]);
  const thoughtFor=id=>thoughts.find(x=>x.user_id===id);
  const thoughtTextColor=color=>{const h=String(color||"#ffffff").replace("#","");if(!/^[0-9a-f]{6}$/i.test(h))return "#20242b";const r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);return (0.299*r+0.587*g+0.114*b)<145?"#ffffff":"#20242b";};
  const ThoughtBubble=({id,own=false,compact=false})=>{const thought=thoughtFor(id);const bg=thought?.background_color||"#fff";return <button type="button" className={`thought-bubble ${compact?"compact":""} ${own?"own":""}`} style={{background:bg,color:thoughtTextColor(bg)}} onClick={()=>own?go("Thought"):openUserProfile(id)}>{thought?.thought_text|| (own?"Thought":"")}</button>;};

  const loadMessages=async conversationId=>{if(!conversationId)return;const [{data,error:e},{data:receiptRows,error:receiptError}]=await Promise.all([
    supabase.from("messages").select("*").eq("conversation_id",conversationId).order("created_at",{ascending:true}).limit(200),
    supabase.from("conversation_reads").select("user_id,last_read_at").eq("conversation_id",conversationId)
  ]);if(e)setError(e.message);if(receiptError)setError(receiptError.message);else{
    const receipts=Object.fromEntries((receiptRows||[]).map(r=>[r.user_id,r.last_read_at]));
    const recipientIds=Object.keys(receipts).filter(id=>id!==user?.id);
    setMessages((data||[]).map(m=>({...m,seen_by_recipient:m.sender_id===user?.id&&recipientIds.some(id=>receipts[id]&&new Date(receipts[id])>=new Date(m.created_at))})));
    await markConversationRead(conversationId);
  }};
  // Open at the newest message and keep the newest message in view.
  useEffect(()=>{
    const el=chatMessagesRef.current;
    if(!el||!activeConversation)return;
    let secondFrame=0;
    const firstFrame=window.requestAnimationFrame(()=>{
      el.scrollTo({top:el.scrollHeight,behavior:"auto"});
      secondFrame=window.requestAnimationFrame(()=>{
        if(chatMessagesRef.current===el)el.scrollTo({top:el.scrollHeight,behavior:"auto"});
      });
    });
    return ()=>{window.cancelAnimationFrame(firstFrame);if(secondFrame)window.cancelAnimationFrame(secondFrame);};
  },[activeConversation,messages.length]);
  // Refresh read receipts independently of Realtime. This keeps the sender's
  // message ticks accurate even when the database Realtime publication is off.
  useEffect(()=>{
    if(!user?.id||!activeConversation)return;
    let alive=true;
    const refreshSeen=async()=>{
      const {data,error}=await supabase.from("conversation_reads")
        .select("user_id,last_read_at").eq("conversation_id",activeConversation);
      if(!alive||error)return;
      const otherReads=(data||[]).filter(r=>r.user_id!==user.id&&r.last_read_at)
        .map(r=>new Date(r.last_read_at).getTime());
      const latestOtherRead=otherReads.length?Math.max(...otherReads):0;
      setMessages(prev=>prev.map(m=>m.sender_id===user.id?{
        ...m,seen_by_recipient:latestOtherRead>=new Date(m.created_at).getTime()
      }:m));
    };
    refreshSeen();
    const timer=window.setInterval(refreshSeen,2500);
    const onVisible=()=>{if(document.visibilityState==="visible")refreshSeen();};
    document.addEventListener("visibilitychange",onVisible);
    return()=>{alive=false;window.clearInterval(timer);document.removeEventListener("visibilitychange",onVisible);};
  },[user?.id,activeConversation]);

  const currentChatTheme=activeConversation?(chatThemes[activeConversation]||{type:"default"}):{type:"default"};
  const chooseChatTheme=theme=>{if(!activeConversation)return;const next={...chatThemes,[activeConversation]:{...(chatThemes[activeConversation]||{}),...theme,bubble:chatThemes[activeConversation]?.bubble||""}};setChatThemes(next);try{localStorage.setItem("synmeet-chat-themes",JSON.stringify(next));}catch{}};
  const chooseChatBubble=bubble=>{if(!activeConversation)return;const next={...chatThemes,[activeConversation]:{...(chatThemes[activeConversation]||{}),bubble}};setChatThemes(next);try{localStorage.setItem("synmeet-chat-themes",JSON.stringify(next));}catch{}};
  const uploadChatThemeImage=file=>{if(!file)return;if(!file.type.startsWith("image/")){setError("Please choose an image only. Videos are not supported for chat themes.");return;}if(file.size>5*1024*1024){setError("Chat theme image must be 5 MB or smaller.");return;}const reader=new FileReader();reader.onload=()=>chooseChatTheme({type:"image",image:reader.result});reader.readAsDataURL(file);};
  const startChat=async otherId=>{if(!user){openAuth("login");return;}if(!isFriend(otherId)){setError("You can message friends only. Send a friend request first.");return;}if(blockedUsers.some(x=>x.blocked_id===otherId)||blockedByUsers.includes(otherId)){setError("Messaging is unavailable for this account.");return;}const {data,error:e}=await supabase.rpc("synmeet_get_direct_conversation",{other_user:otherId});if(e){setError(e.message);return;}const {data:privateRow,error:privateError}=await supabase.from("private_chat_members").select("conversation_id").eq("user_id",user.id).eq("conversation_id",data).maybeSingle();if(privateError){setError(privateError.message);return;}if(privateRow){setPendingPrivateOpen({conversationId:data,friendId:otherId});return;}await loadConversations();setActiveConversation(data);go("Messages");loadMessages(data);};
  const deleteChatMessage=async(forEveryone)=>{if(!messageAction)return;const {error:e}=await supabase.rpc("synmeet_delete_message",{p_message:messageAction.id,p_for_everyone:forEveryone});if(e)setError(e.message);else await loadMessages(activeConversation);setMessageAction(null);};
  const createMessengerGroup=async()=>{if(!groupNameDraft.trim()||!groupSelected.length)return;try{let avatarUrl=null;if(groupAvatarFile)avatarUrl=await uploadMedia("posts",groupAvatarFile);const {data,error:e}=await supabase.rpc("synmeet_create_group_chat",{p_title:groupNameDraft.trim(),p_member_ids:groupSelected,p_avatar_url:avatarUrl});if(e)throw e;setGroupCreateOpen(false);setGroupNameDraft("");setGroupSelected([]);setGroupAvatarFile(null);await loadConversations();setActiveConversation(data);await loadMessages(data);setMessengerMenu(false);}catch(err){setError(err.message);}};
  const groupManage=async(action,value=null,target=null)=>{if(!activeConversation)return;const {error:e}=await supabase.rpc("synmeet_group_manage",{p_conversation:activeConversation,p_action:action,p_value:value,p_target:target});if(e){setError(e.message);return;}setGroupDetailsOpen(false);if(action==="leave"||action==="delete"){setActiveConversation(null);setMessages([]);}await loadConversations();};
  const enterPrivateChat=async()=>{if(!privatePassword)return;const fn=privateSetupMode?"synmeet_set_private_chat_password":"synmeet_check_private_chat_password";const {data,error:e}=await supabase.rpc(fn,{p_password:privatePassword});if(e){setError(e.message);return;}if(!privateSetupMode&&!data){setError("Incorrect private chat password.");return;}setPrivatePassword("");setPrivateSetupOpen(false);setPrivateUnlocked(true);go("Messages");await loadConversations();};
  const addPrivateConversation=async()=>{if(!privateSelected.length)return;for(const id of privateSelected){const {data,error:e}=await supabase.rpc("synmeet_get_direct_conversation",{other_user:id});if(e){setError(e.message);return;}const {error:pe}=await supabase.rpc("synmeet_set_conversation_private",{p_conversation:data,p_private:true});if(pe){setError(pe.message);return;}}setPrivateSelectOpen(false);setPrivateSelected([]);await loadConversations();};
  const openPrivateAction=(conversation,fromTouch=false)=>{suppressPrivateOpen.current=fromTouch;setPrivateAction(conversation);};
  const startPrivateLongPress=(conversation)=>{if(privateLongPressTimer.current)window.clearTimeout(privateLongPressTimer.current);privateLongPressTimer.current=window.setTimeout(()=>openPrivateAction(conversation,true),550);};
  const cancelPrivateLongPress=()=>{if(privateLongPressTimer.current){window.clearTimeout(privateLongPressTimer.current);privateLongPressTimer.current=null;}};
  const removePrivateConversation=async(id)=>{setPrivateAction(null);if(activeConversation===id){setActiveConversation(null);setMessages([]);}const {error:e}=await supabase.rpc("synmeet_set_conversation_private",{p_conversation:id,p_private:false});if(e)setError(e.message);else await loadConversations();};
  const sendMessage=async e=>{e.preventDefault();if(!messageText.trim()||!activeConversation)return;const currentChat=conversations.find(c=>c.id===activeConversation);const otherId=currentChat?.member_ids?.find(id=>id!==user?.id);if(otherId&&(blockedUsers.some(x=>x.blocked_id===otherId)||blockedByUsers.includes(otherId))){setError("Messaging is unavailable for this account.");return;}const content=messageText.trim();const {error:e2}=await supabase.from("messages").insert({conversation_id:activeConversation,sender_id:user.id,content});if(e2)setError(e2.message);else{broadcastTyping(false);if(typingStopTimerRef.current)window.clearTimeout(typingStopTimerRef.current);setMessageText("");setShowMessageEmoji(false);playMessageSound();loadMessages(activeConversation);}};
  const sendChatPhoto=async file=>{if(!file||!activeConversation)return;if(!user){openAuth("login");return;}if(!file.type.startsWith("image/")){setError("Please choose an image file.");return;}if(file.size>10*1024*1024){setError("Image must be 10 MB or smaller.");return;}try{const url=await uploadMedia("posts",file);const content=`[[synmeet-image]]${url}`;const {error:e}=await supabase.from("messages").insert({conversation_id:activeConversation,sender_id:user.id,content});if(e)throw e;setShowMessageEmoji(false);await loadMessages(activeConversation);}catch(err){setError(`Could not send photo: ${err.message}`);}};
  const createGroup=async e=>{e.preventDefault();if(!user){openAuth("login");return;}if(!groupName.trim())return;const {data,error:e2}=await supabase.from("social_groups").insert({owner_id:user.id,name:groupName.trim(),description:groupDescription.trim(),privacy:groupPrivacy}).select().single();if(e2){setError(e2.message);return;}const {error:me}=await supabase.from("group_members").insert({group_id:data.id,user_id:user.id,role:"owner"});if(me)setError(me.message);setGroupName("");setGroupDescription("");loadSocial();};
  const joinGroup=async id=>{const {error:e}=await supabase.from("group_members").insert({group_id:id,user_id:user.id,role:"member"});if(e)setError(e.message);else loadSocial();};
  const markRead=async id=>{const {error:e}=await supabase.from("notifications").update({is_read:true}).eq("id",id).eq("user_id",user.id);if(e)setError(e.message);else loadSocial();};
  const markAllRead=async()=>{if(!user||!unread)return;const {error:e}=await supabase.from("notifications").update({is_read:true}).eq("user_id",user.id).eq("is_read",false);if(e)setError(e.message);else{setNotifications(prev=>prev.map(n=>({...n,is_read:true})));}};
  const toggleNotificationSelection=id=>setSelectedNotificationIds(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id]);
  const deleteSelectedNotifications=async()=>{if(!user||!selectedNotificationIds.length||deletingNotifications)return;setDeletingNotifications(true);const {error:e}=await supabase.from("notifications").delete().eq("user_id",user.id).in("id",selectedNotificationIds);if(e)setError(e.message);else{setNotifications(v=>v.filter(n=>!selectedNotificationIds.includes(n.id)));setSelectedNotificationIds([]);if(!notifications.length||selectedNotificationIds.length>=notifications.length)setNotificationDeleteMode(false);}setDeletingNotifications(false);};
  const openNotification=async n=>{if(notificationDeleteMode){toggleNotificationSelection(n.id);return;}await markRead(n.id);if(!n.entity_id)return;if(n.kind?.includes("reel")){openReel(n.entity_id);return;}if(n.kind?.includes("post")){setPendingPostId(n.entity_id);go("Home");}};
  const finishWelcome=()=>{if(user?.id){try{localStorage.setItem(`synmeet_welcome_seen_${user.id}`,"1");}catch{}}setWelcomeStep(-1);};
  const switchToAccount=async account=>{setEmail(account?.email||"");setPassword("");setAuthMode("login");setAuthError("");setAuthMessage("Sign in to switch to this account.");await logout();};
  const addAnotherAccount=()=>{setEmail("");setPassword("");setAuthMode("login");setAuthError("");setAuthMessage("Sign in to add another account to this device.");setAddAccountFlow(true);setAuthOpen(true);};
  const backFromAddAccount=()=>{setAuthOpen(false);setAddAccountFlow(false);setAuthError("");setAuthMessage("");setPassword("");};


  // Voice call helpers are isolated from the existing Messenger message flow.
  const sendVoiceSignal=useCallback(async(targetId,signal)=>{
    if(!targetId)return;
    const channel=supabase.channel(`synmeet-voice-${targetId}`);
    await new Promise(resolve=>{
      let finished=false;
      const finish=()=>{if(finished)return;finished=true;supabase.removeChannel(channel);resolve();};
      channel.subscribe(async status=>{
        if(status==="SUBSCRIBED"){
          try{await channel.send({type:"broadcast",event:"signal",payload:{...signal,from:user?.id}});}catch(e){console.error("Voice signal failed",e);}
          finish();
        }else if(status==="CHANNEL_ERROR"||status==="TIMED_OUT"||status==="CLOSED"){finish();}
      });
    });
  },[user?.id]);

  const cleanupVoiceCall=useCallback(()=>{
    voiceSignalReadyRef.current=false;
    voicePendingCandidatesRef.current=[];
    voiceLocalCandidatesRef.current=[];
    if(voicePcRef.current){voicePcRef.current.ontrack=null;voicePcRef.current.onicecandidate=null;voicePcRef.current.close();voicePcRef.current=null;}
    if(voiceLocalStreamRef.current){voiceLocalStreamRef.current.getTracks().forEach(track=>track.stop());voiceLocalStreamRef.current=null;}
    if(voiceRemoteAudioRef.current)voiceRemoteAudioRef.current.srcObject=null;
    if(voiceRingtoneRef.current.timer)window.clearInterval(voiceRingtoneRef.current.timer);
    voiceRingtoneRef.current.timer=null;
    if(voiceRingtoneRef.current.context){voiceRingtoneRef.current.context.close().catch(()=>{});voiceRingtoneRef.current.context=null;}
    voiceCallRef.current=null;
    setVoiceCall(null);setVoiceMuted(false);setVoiceElapsed(0);
  },[]);

  const flushVoiceCandidates=useCallback(async()=>{
    const pc=voicePcRef.current,call=voiceCallRef.current;
    if(!pc||!call?.peerId||!voiceSignalReadyRef.current)return;
    const queued=voiceLocalCandidatesRef.current.splice(0);
    for(const candidate of queued)await sendVoiceSignal(call.peerId,{type:"candidate",callId:call.id,candidate});
  },[sendVoiceSignal]);

  const createVoicePeer=useCallback((peerId,callId)=>{
    const pc=new RTCPeerConnection({iceServers:[
      {urls:"stun:stun.l.google.com:19302"},
      {urls:"stun:stun1.l.google.com:19302"}
    ]});
    voicePcRef.current=pc;
    voiceLocalStreamRef.current?.getTracks().forEach(track=>pc.addTrack(track,voiceLocalStreamRef.current));
    pc.ontrack=event=>{
      const stream=event.streams?.[0];
      if(voiceRemoteAudioRef.current&&stream){voiceRemoteAudioRef.current.srcObject=stream;voiceRemoteAudioRef.current.play().catch(()=>{});}
    };
    pc.onicecandidate=event=>{
      if(!event.candidate)return;
      if(voiceSignalReadyRef.current)sendVoiceSignal(peerId,{type:"candidate",callId,candidate:event.candidate.toJSON()});
      else voiceLocalCandidatesRef.current.push(event.candidate.toJSON());
    };
    pc.onconnectionstatechange=()=>{
      if(pc.connectionState==="connected"){
        const active=voiceCallRef.current;
        if(active?.id===callId){
          const connectedAt=active.connectedAt||Date.now();
          const connectedCall={...active,status:"connected",connectedAt};
          voiceCallRef.current=connectedCall;
          saveVoiceCallLog({id:active.id,peerId:active.peerId,peerName:active.peerName,peerAvatar:active.peerAvatar,direction:active.role,status:"connected",startedAt:active.startedAt,connectedAt});
          updateVoiceCallMessage(active.callLogMessageId,{status:"connected",connectedAt});
          setVoiceCall(prev=>prev?.id===callId?connectedCall:prev);
        }
      }
      if(pc.connectionState==="failed")setError("Voice connection failed. Please try again or check your network.");
    };
    return pc;
  },[sendVoiceSignal,setError]);

  const acceptVoiceCall=async()=>{
    const call=voiceCallRef.current;
    if(!call||call.role!=="incoming"||!call.offer)return;
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw new Error("This browser does not support microphone access. Open SynMeet over HTTPS or localhost.");
      const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
      voiceLocalStreamRef.current=stream;
      const pc=createVoicePeer(call.peerId,call.id);
      await pc.setRemoteDescription(new RTCSessionDescription(call.offer));
      for(const candidate of voicePendingCandidatesRef.current.splice(0)){try{await pc.addIceCandidate(new RTCIceCandidate(candidate));}catch{}}
      const answer=await pc.createAnswer();
      await pc.setLocalDescription(answer);
      voiceCallRef.current={...call,status:"connecting"};
      setVoiceCall(prev=>prev?.id===call.id?{...prev,status:"connecting"}:prev);
      await sendVoiceSignal(call.peerId,{type:"answer",callId:call.id,answer:pc.localDescription.toJSON()});
      voiceSignalReadyRef.current=true;
      await flushVoiceCandidates();
    }catch(err){cleanupVoiceCall();setError(err?.message||"Could not answer the voice call.");}
  };

  const createVoiceCallMessage=async({callId,peerId,peerName,startedAt})=>{
    if(!activeConversation||!user?.id)return null;
    const payload={callId,peerId,peerName,callerId:user.id,callerName:profile?.full_name||displayName||"SynMeet member",callerAvatar:profile?.avatar_url||null,status:"calling",startedAt};
    const {data,error:e}=await supabase.from("messages").insert({conversation_id:activeConversation,sender_id:user.id,content:`[[synmeet-voice-call]]${JSON.stringify(payload)}`}).select("id").single();
    if(e){console.error("Could not save voice call in chat",e);return null;}
    await loadMessages(activeConversation);return data?.id||null;
  };
  const updateVoiceCallMessage=async(messageId,patch)=>{
    if(!messageId||!user?.id)return;
    const {data,error:e}=await supabase.from("messages").select("content,conversation_id").eq("id",messageId).maybeSingle();
    if(e||!data?.content?.startsWith("[[synmeet-voice-call]]"))return;
    try{const old=JSON.parse(data.content.slice("[[synmeet-voice-call]]".length));const {error:ue}=await supabase.from("messages").update({content:`[[synmeet-voice-call]]${JSON.stringify({...old,...patch})}`}).eq("id",messageId);if(ue)console.error("Could not update voice call record",ue);if(activeConversation===data.conversation_id)await loadMessages(data.conversation_id);}catch(err){console.error("Invalid voice call record",err);}
  };

  const startVoiceCall=async(conversationId=activeConversation)=>{
    const chat=conversations.find(c=>c.id===conversationId);
    if(!user||!chat||chat.is_group)return;
    const peerId=chat.member_ids?.find(id=>id!==user.id);
    if(!peerId)return;
    if(blockedUsers.some(x=>x.blocked_id===peerId)||blockedByUsers.includes(peerId)){setError("Voice calling is unavailable for this account.");return;}
    if(voiceCallRef.current){setError("You already have an active voice call.");return;}
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw new Error("Microphone access requires HTTPS or localhost in your browser.");
      const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
      voiceLocalStreamRef.current=stream;
      const callId=window.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const peerName=chat.other_profile?.full_name||chat.title||"SynMeet member";
      const peerAvatar=chat.other_profile?.avatar_url||null;
      const peerOnline=onlineUserIds.has(peerId);
      const startedAt=Date.now();
      const callLogMessageId=await createVoiceCallMessage({callId,peerId,peerName,startedAt});
      const call={id:callId,role:"outgoing",status:peerOnline?"ringing":"calling",peerId,peerName,peerAvatar,peerUserId:peerId,startedAt,callLogMessageId};
      voiceCallRef.current=call;setVoiceCall(call);saveVoiceCallLog({id:call.id,peerId:call.peerId,peerName:call.peerName,peerAvatar:call.peerAvatar,direction:"outgoing",status:"calling",startedAt:call.startedAt});
      const pc=createVoicePeer(peerId,callId);
      const offer=await pc.createOffer();
      await pc.setLocalDescription(offer);
      await sendVoiceSignal(peerId,{type:"invite",callId,callLogMessageId,callerName:profile?.full_name||user.email||"SynMeet member",callerAvatar:profile?.avatar_url||null,offer:pc.localDescription.toJSON()});
      voiceSignalReadyRef.current=true;
      await flushVoiceCandidates();
    }catch(err){cleanupVoiceCall();setError(err?.message||"Could not start the voice call.");}
  };

  const declineVoiceCall=async()=>{
    const call=voiceCallRef.current;if(!call)return;
    await sendVoiceSignal(call.peerId,{type:"decline",callId:call.id});
    saveVoiceCallLog({id:call.id,peerId:call.peerId,peerName:call.peerName,peerAvatar:call.peerAvatar,direction:call.role,status:"declined",startedAt:call.startedAt,endedAt:Date.now()});
    await updateVoiceCallMessage(call.callLogMessageId,{status:"declined",endedAt:Date.now()});
    cleanupVoiceCall();
  };
  const endVoiceCall=async()=>{
    const call=voiceCallRef.current;
    if(call){
      const endedAt=Date.now();
      const connectedAt=call.connectedAt||null;
      const durationSeconds=connectedAt?Math.max(0,Math.floor((endedAt-connectedAt)/1000)):null;
      await sendVoiceSignal(call.peerId,{type:"end",callId:call.id});
      const finalStatus=connectedAt?"completed":"no_response";
      saveVoiceCallLog({id:call.id,peerId:call.peerId,peerName:call.peerName,peerAvatar:call.peerAvatar,direction:call.role,status:finalStatus,startedAt:call.startedAt,connectedAt,endedAt,durationSeconds});
      await updateVoiceCallMessage(call.callLogMessageId,{status:finalStatus,connectedAt,endedAt,durationSeconds});
    }
    cleanupVoiceCall();
  };
  const toggleVoiceMute=()=>{
    const next=!voiceMuted;
    voiceLocalStreamRef.current?.getAudioTracks().forEach(track=>{track.enabled=!next;});
    setVoiceMuted(next);
  };

  const handleVoiceSignal=useCallback(async signal=>{
    if(!signal?.type||!signal.from)return;
    if(signal.type==="invite"){
      // Do not auto-decline based on the locally cached friends list.
      // A stale/mismatched friends array was incorrectly rejecting valid incoming calls.
      // Only decline automatically when this recipient has explicitly blocked the caller.
      // The RPC-backed "blocked by" list can be stale or differently shaped on another
      // device, which was causing valid incoming calls to be rejected immediately.
      const blockedByMe=blockedUsers.some(x=>x.blocked_id===signal.from);
      if(blockedByMe){await sendVoiceSignal(signal.from,{type:"decline",callId:signal.callId});return;}
      // Ignore duplicate delivery of the same invitation.
      // Clear abandoned ringing/calling states so a previous missed call cannot
      // make this account appear permanently busy on every later attempt.
      const activeCall=voiceCallRef.current;
      if(activeCall){
        if(activeCall.id===signal.callId&&activeCall.peerId===signal.from)return;
        const pendingStatuses=["incoming","calling","ringing"];
        const pendingAge=Date.now()-(activeCall.startedAt||0);
        const abandonedPending=pendingStatuses.includes(activeCall.status)&&pendingAge>45000;
        if(abandonedPending){
          cleanupVoiceCall();
        }else if(activeCall.status==="connected"||activeCall.status==="connecting"||pendingStatuses.includes(activeCall.status)){
          await sendVoiceSignal(signal.from,{type:"busy",callId:signal.callId});
          return;
        }else{
          cleanupVoiceCall();
        }
      }
      const senderProfile=friendProfiles[signal.from]||{};
      const incomingCall={id:signal.callId,role:"incoming",status:"incoming",peerId:signal.from,peerUserId:signal.from,peerName:signal.callerName||senderProfile.full_name||"SynMeet member",peerAvatar:signal.callerAvatar||senderProfile.avatar_url||null,offer:signal.offer,startedAt:Date.now(),callLogMessageId:signal.callLogMessageId||null};
      voiceCallRef.current=incomingCall;setVoiceCall(incomingCall);saveVoiceCallLog({id:incomingCall.id,peerId:incomingCall.peerId,peerName:incomingCall.peerName,peerAvatar:incomingCall.peerAvatar,direction:"incoming",status:"incoming",startedAt:incomingCall.startedAt});
      return;
    }
    const current=voiceCallRef.current;
    if(!current||current.id!==signal.callId||current.peerId!==signal.from)return;
    if(signal.type==="answer"&&voicePcRef.current){
      try{
        await voicePcRef.current.setRemoteDescription(new RTCSessionDescription(signal.answer));
        for(const candidate of voicePendingCandidatesRef.current.splice(0)){try{await voicePcRef.current.addIceCandidate(new RTCIceCandidate(candidate));}catch{}}
        setVoiceCall(prev=>prev?.id===signal.callId?{...prev,status:"connecting"}:prev);
      }catch(err){setError("Could not establish the voice call: "+(err?.message||"unknown error"));cleanupVoiceCall();}
    }else if(signal.type==="candidate"){
      if(voicePcRef.current?.remoteDescription){try{await voicePcRef.current.addIceCandidate(new RTCIceCandidate(signal.candidate));}catch{}}
      else voicePendingCandidatesRef.current.push(signal.candidate);
    }else if(signal.type==="decline"||signal.type==="end"){
      const endedAt=Date.now();
      const connectedAt=current.connectedAt||null;
      const durationSeconds=connectedAt?Math.max(0,Math.floor((endedAt-connectedAt)/1000)):null;
      const finalStatus=signal.type==="decline"?"no_response":(connectedAt?"completed":"no_response");
      saveVoiceCallLog({id:current.id,peerId:current.peerId,peerName:current.peerName,peerAvatar:current.peerAvatar,direction:current.role,status:finalStatus,startedAt:current.startedAt,connectedAt,endedAt,durationSeconds});
      await updateVoiceCallMessage(current.callLogMessageId,{status:finalStatus,connectedAt,endedAt,durationSeconds});
      cleanupVoiceCall();
      if(signal.type==="decline")setPublishToast("Voice call declined.");
    }else if(signal.type==="busy"){
      saveVoiceCallLog({id:current.id,peerId:current.peerId,peerName:current.peerName,peerAvatar:current.peerAvatar,direction:current.role,status:"busy",startedAt:current.startedAt,endedAt:Date.now()});
      cleanupVoiceCall();setError("This person is busy on another call.");
    }
  },[cleanupVoiceCall,sendVoiceSignal,blockedUsers,friendProfiles]);

  // Update the callback each render, but subscribe only when the signed-in user changes.
  // Previously the callback changed whenever friends/block state refreshed; the effect
  // then cleaned up the active WebRTC call, which made the call page disappear instantly.
  voiceSignalHandlerRef.current=handleVoiceSignal;
  useEffect(()=>{
    if(!user?.id)return;
    const channel=supabase.channel(`synmeet-voice-${user.id}`,{config:{broadcast:{self:false}}})
      .on("broadcast",{event:"signal"},({payload})=>{voiceSignalHandlerRef.current?.(payload);})
      .subscribe();
    voiceSignalChannelRef.current=channel;
    return()=>{
      supabase.removeChannel(channel);
      voiceSignalChannelRef.current=null;
      cleanupVoiceCall();
    };
  },[user?.id,cleanupVoiceCall]);

  // Messenger-style repeating ringback for the caller and ringtone for the recipient.
  // The tone is synthesized locally, so no external audio file or network request is needed.
  useEffect(()=>{
    const shouldRing=voiceCall&&(voiceCall.status==="incoming"||voiceCall.status==="ringing"||voiceCall.status==="calling");
    if(!shouldRing)return;
    let context;
    try{
      const AudioContextClass=window.AudioContext||window.webkitAudioContext;
      if(!AudioContextClass)return;
      context=new AudioContextClass();
      voiceRingtoneRef.current.context=context;
      const incoming=voiceCall.status==="incoming";
      const playTone=()=>{
        if(context.state==="closed")return;
        const base=context.currentTime;
        // Two short, paired-tone bursts followed by a clear pause.
        const frequencies=incoming?[660,880]:[440,480];
        const bursts=incoming?[0,0.48]:[0,0.62];
        bursts.forEach((offset)=>{
          frequencies.forEach((frequency,index)=>{
            const oscillator=context.createOscillator();
            const gain=context.createGain();
            const start=base+offset+(index*0.012);
            const end=start+0.34;
            oscillator.type="sine";
            oscillator.frequency.setValueAtTime(frequency,start);
            gain.gain.setValueAtTime(0.0001,start);
            gain.gain.exponentialRampToValueAtTime(incoming?0.085:0.065,start+0.025);
            gain.gain.setValueAtTime(incoming?0.085:0.065,start+0.25);
            gain.gain.exponentialRampToValueAtTime(0.0001,end);
            oscillator.connect(gain);gain.connect(context.destination);
            oscillator.start(start);oscillator.stop(end+0.015);
          });
        });
      };
      const startRinging=async()=>{
        try{
          if(context.state==="suspended")await context.resume();
          if(context.state!=="closed")playTone();
        }catch{}
      };
      startRinging();
      voiceRingtoneRef.current.timer=window.setInterval(startRinging,incoming?2200:3200);
    }catch{}
    return()=>{
      if(voiceRingtoneRef.current.timer)window.clearInterval(voiceRingtoneRef.current.timer);
      voiceRingtoneRef.current.timer=null;
      if(context&&context.state!=="closed")context.close().catch(()=>{});
      if(voiceRingtoneRef.current.context===context)voiceRingtoneRef.current.context=null;
    };
  },[voiceCall?.id,voiceCall?.status]);

  useEffect(()=>{
    if(voiceCall?.status!=="connected"){setVoiceElapsed(0);return;}
    const update=()=>setVoiceElapsed(Math.max(0,Math.floor((Date.now()-(voiceCall.connectedAt||Date.now()))/1000)));
    update();const timer=window.setInterval(update,1000);return()=>window.clearInterval(timer);
  },[voiceCall?.id,voiceCall?.status,voiceCall?.connectedAt]);

  const voiceTimeLabel=`${String(Math.floor(voiceElapsed/60)).padStart(2,"0")}:${String(voiceElapsed%60).padStart(2,"0")}`;

  const filteredPosts=useMemo(()=>posts.filter(p=>`${p.content||""} ${p.author?.full_name||""} ${p.author?.username||""}`.toLowerCase().includes(search.toLowerCase())),[posts,search]);
  const visibleFeedReels=useMemo(()=>reels.filter(r=>!blockedUsers.some(b=>b.blocked_id===r.user_id)&&!blockedByUsers.includes(r.user_id)),[reels,blockedUsers,blockedByUsers]);
  // Home contains regular posts and uploaded videos only. Reels stay in the Reels tab.
  const homeTimeline=useMemo(()=>filteredPosts
    .filter(p=>p.post_type!=="reel")
    .map(p=>({...p,feedKind:"post"}))
    .sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)),[filteredPosts]);
  const myFriends=useMemo(()=>friends.filter(f=>f.sender_id===user?.id||f.receiver_id===user?.id),[friends,user?.id]);
  const unread=notifications.filter(n=>!n.is_read).length;
  // Automatically mark every unread notification as read whenever Notification Center opens.
  useEffect(()=>{if(page==="Notifications"&&user&&unread>0)markAllRead();},[page,user?.id,unread]);
  const unreadMessageChats=conversations.filter(c=>(c.unread_count||0)>0).length;
  const isFriend=id=>myFriends.some(f=>f.sender_id===id||f.receiver_id===id);
  const relationshipFor=id=>friends.find(f=>(f.sender_id===id&&f.receiver_id===user?.id)||(f.receiver_id===id&&f.sender_id===user?.id))||incoming.find(f=>f.sender_id===id)||outgoing.find(f=>f.receiver_id===id);
  const userMembership=id=>groupMembers.find(m=>m.group_id===id);

  const postCardContext={user,viewedPostsRef,setError,setPostStats,reactions,comments,react,openUserProfile,openPostVideo,postStats,editPost,deletePost,savePost,sharePost,addPostToStory,savedIds,comment,editComment,deleteComment};

  const renderFeed=()=> <><div className="stories-strip"><button className="story-create" onClick={()=>user?setStoryComposerOpen(true):openAuth("login")}><span className="story-create-media"><Plus/></span><b>Create story</b></button>{Object.values(stories.filter(s=>(!s.expires_at||new Date(s.expires_at)>new Date())&&!blockedUsers.some(b=>b.blocked_id===s.user_id)&&!blockedByUsers.includes(s.user_id)).reduce((groups,s)=>{(groups[s.user_id]??=[]).push(s);return groups;},{})).map(group=>{const s=group[0],i=stories.findIndex(x=>x.id===s.id),owner=s.user_id===user?.id?profile:(s.author||{});return <button className="story-chip story-group-chip" key={s.user_id} onClick={()=>openStory(i)}>{s.media_type==="text"?<strong className={`story-text-thumb bg-${s.text_background||"plain"}`}>{(s.text_content||"").slice(0,34)}</strong>:s.media_type==="video"?<video src={s.media_url} muted playsInline preload="metadata"/>:<img src={s.media_url||""} alt="" onError={e=>retryStoryImage(s,e)}/>}<span className="story-owner-avatar"><Avatar size={38} src={owner?.avatar_url} name={owner?.full_name}/>{onlineUserIds.has(s.user_id)&&<i className="online-dot"/>}</span><span className="story-group-name">{owner?.full_name|| (s.user_id===user?.id?"Your story":"Story")}</span></button>;})}</div>
    <div className="composer composer-launcher"><div className="composer-row"><Avatar src={profile?.avatar_url} name={displayName} verified={profile?.is_verified}/><button type="button" className="composer-prompt" onClick={()=>user?setComposerOpen(true):openAuth("login")}>{user?`What's on your mind, ${displayName.split(" ")[0]}?`:"Sign in to share a post"}</button></div><div className="composer-launch-actions"><button type="button" onClick={()=>user?setComposerOpen(true):openAuth("login")}><ImageIcon size={18}/> Photo</button><button type="button" onClick={()=>user?videoInput.current?.click():openAuth("login")}><Video size={18}/> Video</button><button type="button" onClick={openReelComposer}><Play size={18}/> Reel</button></div></div>
    <div className="posts-list">
      {loading?<div className="loading">Loading feed…</div>:(()=>{
        const repeatedTimeline=Array.from({length:feedRounds+1},(_,round)=>homeTimeline.map((item,index)=>({...item,renderKey:`${round}-${index}`}))).flat();
        return repeatedTimeline.map(item=>item.feedKind==="reel"?
          <article className="post-card reel-feed-card" key={`reel-${item.id}-${item.renderKey}`}>
            <header className="post-head">
              <Avatar src={item.author?.avatar_url} name={item.author?.full_name} verified={item.author?.is_verified}/>
              <div className="post-author"><strong><button className="author-link" onClick={()=>openUserProfile(item.user_id)}>{item.author?.full_name||"SynMeet member"}</button> {item.author?.is_verified&&<BadgeCheck className="verified-badge"/>}</strong><span>{item.author?.username?`@${item.author.username} · `:""}{fmt(item.created_at)} · Reel</span></div>
            </header>
            {item.caption&&<p className="post-text">{item.caption}</p>}
            <button className="reel-home-preview" onClick={()=>openReel(item.id)}><video src={item.video_url} muted playsInline preload="metadata" className="post-video"/><span><Play/> Watch Reels · {item.view_count||0} views</span></button><div className="post-actions"><button onClick={()=>addPostToStory(item)}><Plus size={18}/> Story</button><button onClick={()=>openShare("reel",item)}><Share2 size={18}/> Share</button><button onClick={()=>openUserProfile(item.user_id)}><UserRound size={18}/> Profile</button><button className={savedReelIds.includes(item.id)?"active":""} onClick={()=>saveReel(item.id)}><Bookmark size={18}/> {savedReelIds.includes(item.id)?"Saved":"Save"}</button></div>
          </article>
          :<PostCard key={`post-${item.id}-${item.renderKey}`} post={item} context={postCardContext}/>);
      })()}
      {!loading&&!homeTimeline.length&&<div className="empty-state"><Users/><h3>Your feed is ready</h3><p>Follow people or add friends to see their updates.</p></div>}
    </div></>;

  if(!isOnline&&!offlineModeActive){
    return <div className={`app-shell offline-screen ${dark?"dark":""}`}><section className="offline-card"><div className="offline-icon"><WifiOff size={42}/></div><h1>Make sure you are connected to the internet</h1><p>SynMeet needs an internet connection to load new posts and messages.</p><h3>Try these tips</h3><ul><li>Check your Wi-Fi or mobile data connection.</li><li>Turn Airplane mode off.</li><li>Reconnect to your network and try again.</li><li>Refresh the page after you are connected.</li></ul>{offlineModeEnabled&&<button className="primary wide" onClick={()=>{setOfflineModeActive(true);go("Reels");}}>Go to the offline mode</button>}<button className="secondary wide" onClick={()=>setIsOnline(navigator.onLine)}>Try again</button></section></div>;
  }

  if(showSplash||!authReady){
    return <div className={`synmeet-splash ${dark?"dark":""}`} aria-label="SynMeet loading">
      <div className="splash-brand"><picture className="synmeet-theme-logo"><img src={dark?synmeetDarkLogo:synmeetLogo} alt="SynMeet logo"/></picture></div>
    </div>;
  }

  // Hard authentication gate: no part of the social app is rendered until a user signs in.
  if(!user){
    return <div className={`app-shell auth-required ${dark?"dark":""}`}>
      <AuthModal mode={authMode} setMode={setAuthMode} onClose={()=>{}} onSubmit={authSubmit} busy={authBusy} error={authError} message={authMessage} name={authName} setName={setAuthName} email={email} setEmail={setEmail} password={password} setPassword={setPassword} locked/>
    </div>;
  }

  if(user&&!restrictionChecked){return <div className="app-shell"><div className="loading">Checking account status…</div></div>;}
  if(user&&myRestriction?.is_restricted){return <div className={`app-shell restriction-screen ${dark?"dark":""}`}><section className="restriction-card"><div className="restriction-icon"><ShieldAlert size={42}/></div><h1>SynMeet has restricted your account</h1><p>Your account has been restricted because of unusual account activity. You cannot access posts, Reels or messages while this restriction is active.</p>{myRestriction.request_pending?<p className="success">Your review request has been sent. Please wait for the admin decision.</p>:<button className="primary wide" disabled={adminBusy} onClick={requestUnrestrict}>Request account review</button>}<button className="secondary wide" onClick={logout}>Wait · Log out</button><button className="secondary wide" onClick={async()=>{await supabase.auth.signOut();setMyRestriction(null);setRestrictionChecked(true);setAuthMode("signup");setAuthOpen(true);}}>Open new account</button></section></div>;}

  return <div className={`app-shell ${dark?"dark":""}`}>
    {publishToast&&<div className="publish-toast" role="status"><span className="publish-toast-check">✓</span><span>{publishToast}</span></div>}
    <header className="topbar"><div className="topbar-left"><button className="mobile-menu icon-btn" onClick={()=>setMenuOpen(v=>!v)}><Menu/></button><button className="brand" onClick={()=>go("Home")} aria-label="SynMeet home"><img key={dark?"dark-logo":"light-logo"} className={`brand-logo ${dark?"brand-logo-dark":"brand-logo-light"}`} src={dark?synmeetDarkLogo:synmeetMark} alt="SynMeet" /></button><div className="search-box"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==="Enter"&&searchPeople()} placeholder="Search SynMeet"/><button onClick={searchPeople}><Search size={15}/></button></div></div>
      <nav className="top-tabs">{[["Home",Home],["Friends",Users],["Reels",Play],["Messages",MessageCircle]].map(([n,I])=><button key={n} className={page===n?"selected":""} onClick={()=>{if(n==="Messages"){setActiveConversation(null);setMessages([]);}go(n);}} title={n}><I/>{n==="Friends"&&incoming.length>0&&<em className="top-tab-badge">{incoming.length}</em>}</button>)}</nav>
      <div className="top-actions"><div className="add-menu-wrap"><button className="primary add-main-button" onClick={()=>setAddMenuOpen(v=>!v)}><Plus size={18}/> Add</button>{addMenuOpen&&<div className="add-menu"><button onClick={()=>{setAddMenuOpen(false);go("Home");setComposerOpen(true);}}><Edit3 size={17}/> Create post</button><button onClick={()=>{setAddMenuOpen(false);go("Home");videoInput.current?.click();}}><Video size={17}/> Add video</button><button onClick={()=>openReelComposer()}><Play size={17}/> Create reel</button></div>}</div><button className="icon-btn" onClick={()=>setDark(v=>!v)} title="Theme">{dark?<Sun/>:<Moon/>}</button><button className="icon-btn notification-btn" onClick={()=>go("Notifications")}><Bell/>{unread>0&&<i>{unread}</i>}</button><button className="profile-top" onClick={()=>user?go("Profile"):openAuth("login")}><Avatar size={34} src={profile?.avatar_url} name={displayName} verified={profile?.is_verified}/></button>{user?<button className="login-button" onClick={logout}><LogOut size={16}/> Logout</button>:<button className="login-button" onClick={()=>openAuth("login")}>Sign in</button>}</div>
    </header>
    <div className="app-layout"><aside className={`left-sidebar ${menuOpen?"open":""}`}><button className="sidebar-user" onClick={()=>user?go("Profile"):openAuth("login")}><Avatar src={profile?.avatar_url} name={displayName}/><span><b>{user?displayName:"Sign in to SynMeet"} {profile?.is_verified&&<BadgeCheck className="verified-badge"/>}</b><small>View your profile</small></span></button><div className="side-label">MENU</div>{NAV.map(([n,I])=><button key={n} className={`nav-item ${page===n?"active":""}`} onClick={()=>{if(n==="Messages"){setActiveConversation(null);setMessages([]);}go(n);}}><I/><span>{language==="bn"?({Home:"হোম",Friends:"বন্ধু",Messages:"বার্তা",Reels:"রিলস",Notifications:"নোটিফিকেশন",Explore:"খুঁজুন",Groups:"গ্রুপ",Saved:"সেভড",Memories:"স্মৃতি",Settings:"সেটিংস"}[n]||n):n}</span>{n==="Notifications"&&unread>0&&<em>{unread}</em>}{n==="Messages"&&unreadMessageChats>0&&<em>{unreadMessageChats}</em>}{n==="Friends"&&incoming.length>0&&<em>{incoming.length}</em>}</button>)}<div className="sidebar-foot">SynMeet · Make connections meaningful.</div></aside>
    <main className="main-content">{error&&<div className="error-banner">{error}<button onClick={()=>setError("")}><X size={16}/></button></div>}
      {page==="Home"&&<div>{renderFeed()}</div>}
      {page==="Thought"&&<><div className="page-heading"><button className="secondary" onClick={()=>go("Profile")}><ArrowLeft size={17}/> Back</button><h1>Share your thought</h1></div><section className="section-card thought-editor"><div className="thought-preview" style={{background:thoughtColor,color:thoughtTextColor(thoughtColor)}}>{thoughtText.trim()||"Share a thought…"}</div><textarea value={thoughtText} onChange={e=>setThoughtText(e.target.value.slice(0,100))} maxLength={100} placeholder="What’s on your mind?"/><div className="thought-color-picker"><b>Bubble colour</b>{["#ffffff","#dbeafe","#fce7f3","#dcfce7","#fef3c7","#ede9fe","#fed7aa","#1f2937"].map(c=><button type="button" key={c} aria-label={`Choose ${c}`} className={thoughtColor===c?"selected":""} style={{background:c}} onClick={()=>setThoughtColor(c)}/>)}</div><small>{thoughtText.length}/100</small><button className="primary wide" onClick={saveThought} disabled={thoughtSaving||!thoughtText.trim()}>{thoughtSaving?"Sharing…":"Share thought"}</button></section></>}
      {page==="Profile"&&<><div className="page-heading"><h1>My Profile</h1></div><section className="profile-card"><div className="cover-photo" style={{backgroundImage:profile?.cover_url?`url(${profile.cover_url})`:undefined}}><button className="cover-change" onClick={()=>coverInput.current?.click()}><Camera size={16}/> Change cover</button><input ref={coverInput} hidden type="file" accept="image/*" onChange={e=>uploadProfile("cover",e.target.files?.[0])}/></div><div className="profile-summary"><div className="profile-avatar-wrap"><ThoughtBubble id={user.id} own/><Avatar size={104} src={profile?.avatar_url} name={displayName} verified={profile?.is_verified}/><button onClick={()=>avatarInput.current?.click()}><Camera size={16}/></button><input ref={avatarInput} hidden type="file" accept="image/*" onChange={e=>uploadProfile("avatar",e.target.files?.[0])}/></div><div className="profile-details"><h2>{displayName} {profile?.is_verified&&<BadgeCheck className="verified-badge" aria-label="Verified"/>}</h2><p>{profile?.username?`@${profile.username}`:"Username not set"}</p><p>{profile?.bio||"Add a bio to your profile."}</p>{profile?.hobby&&<p>Hobby: {profile.hobby}</p>}{profile?.public_email&&<p>Email: {profile.public_email}</p>}{profile?.address&&<p>Address: {profile.address}</p>}{profile?.school&&<p>School / Institute: {profile.school}</p>}{profile?.company&&<p>Company: {profile.company}</p>}{profile?.hometown&&<p>Hometown: {profile.hometown}</p>}</div><button className="secondary edit-profile" onClick={()=>setProfileEdit(v=>!v)}><Edit3 size={16}/> Edit profile</button></div></section>
        {profileEdit&&<form className="edit-profile-form" onSubmit={saveProfile}><label>Full name<input value={profileName} onChange={e=>setProfileName(e.target.value)} required/></label><label>Username<input value={username} onChange={e=>setUsername(e.target.value)}/></label><label>Bio<textarea value={bio} onChange={e=>setBio(e.target.value)}/></label><label>Hobby<input value={hobby} onChange={e=>setHobby(e.target.value)}/></label><label>Public email<input type="email" value={publicEmail} onChange={e=>setPublicEmail(e.target.value)}/></label><label>Address<input value={address} onChange={e=>setAddress(e.target.value)}/></label><label>School / Institute<input value={school} onChange={e=>setSchool(e.target.value)}/></label><label>Company<input value={company} onChange={e=>setCompany(e.target.value)}/></label><label>Hometown<input value={hometown} onChange={e=>setHometown(e.target.value)}/></label><label className="inline-check"><input type="checkbox" checked={privacy} onChange={e=>setPrivacy(e.target.checked)}/> Private profile</label><button className="primary"><Save size={16}/> Save profile</button></form>}
        <div className="profile-highlights">{highlightRows.map(h=><button className="profile-highlight" key={h.id} onClick={()=>openHighlight(h.stories)}><div className="highlight-cover">{h.stories?.media_type==="text"?<span>{(h.stories?.text_content||"").slice(0,30)}</span>:<img src={h.stories?.media_url||""} alt=""/>}</div><small>{h.title||"Highlight"}</small></button>)}</div><div className="profile-stats"><button type="button" className="profile-friends-count" onClick={()=>{setFriendSearch("");setFriendsModalOpen(true);}}><b>{myFriends.length}</b> Friends</button></div><div className="profile-toolbar"><button className="primary" onClick={()=>{setPostFiles([]);setPostText("");setComposerOpen(true);}}><Edit3/> Add post</button><button className="secondary" onClick={()=>videoInput.current?.click()}><Video/> Add video</button><button className="secondary" onClick={openReelComposer}><Play/> Add reel</button><button className="secondary" onClick={()=>setHighlightPicker(true)}>＋ Add highlight</button><button className="secondary" onClick={async()=>{const next=!profile?.is_locked;const {data,error:e}=await supabase.from("profiles").update({is_locked:next}).eq("id",user.id).select().single();if(e)setError(e.message);else setProfile(data);}}><Lock/> {profile?.is_locked?"Unlock profile":"Lock profile"}</button></div>{profile?.is_locked&&<div className="profile-locked"><Lock/> You locked your profile.</div>}<div className="profile-tabs"><button className="active">Posts</button><button onClick={()=>{setFriendSearch("");setFriendsModalOpen(true);}}>Friends ({myFriends.length})</button><button onClick={()=>go("Saved")}>Saved</button></div><div className="posts-list">{[...posts.filter(p=>p.user_id===user?.id).map(p=>({...p,_kind:"post"})),...reels.filter(r=>r.user_id===user?.id).map(r=>({...r,_kind:"reel"}))].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).map(item=>item._kind==="reel"?<article className="post-card profile-reel-card" key={`my-reel-${item.id}`}><header className="post-head"><Avatar src={profile?.avatar_url} name={profile?.full_name} verified={profile?.is_verified}/><div className="post-author"><strong>{profile?.full_name||"You"} {profile?.is_verified&&<BadgeCheck className="verified-badge"/>}</strong><span>{fmt(item.created_at)} · Reel</span></div></header>{item.caption&&<p className="post-text">{item.caption}</p>}<button className="profile-reel-preview" onClick={()=>openReel(item.id)}><video src={item.video_url} muted playsInline preload="metadata"/><span><Play size={18}/> Watch Reel · {item.view_count||0} views</span></button><button className="secondary profile-reel-delete" onClick={()=>deleteReel(item.id)}><Trash2 size={15}/> Delete Reel</button></article>:<PostCard key={`my-post-${item.id}`} post={item} context={postCardContext}/>)}{!posts.some(p=>p.user_id===user?.id)&&!reels.some(r=>r.user_id===user?.id)&&<div className="empty-state"><Users/><h3>No posts or videos yet</h3></div>}</div></>}
      {page==="UserProfile"&&selectedUser&&<>{selectedUser._blocked?<><div className="page-heading"><button className="secondary" onClick={()=>go("Explore")}>← Back</button><h1>Profile</h1></div><div className="section-card blocked-profile-placeholder"><h2>SynMeet user</h2></div></>:<><div className="page-heading"><button className="secondary" onClick={()=>go("Explore")}>← Back</button><h1>Profile</h1></div><section className="profile-card"><div className="cover-photo" style={{backgroundImage:selectedUser.cover_url?`url(${selectedUser.cover_url})`:undefined}}></div><div className="profile-summary"><div className="profile-avatar-wrap">{thoughtFor(selectedUser.id)?.thought_text&&<span className="thought-bubble" style={{background:thoughtFor(selectedUser.id).background_color||"#fff",color:thoughtTextColor(thoughtFor(selectedUser.id).background_color)}}>{thoughtFor(selectedUser.id).thought_text}</span>}<Avatar size={104} src={selectedUser.avatar_url} name={selectedUser.full_name} verified={selectedUser.is_verified}/>{onlineUserIds.has(selectedUser.id)&&<i className="online-dot profile-online-dot"/>}</div><div className="profile-details"><h2>{selectedUser.full_name||"SynMeet member"} {selectedUser.is_verified&&<BadgeCheck className="verified-badge" aria-label="Verified"/>}</h2><p>{selectedUser.username?`@${selectedUser.username}`:""}</p><p>{selectedUser.bio||"No bio yet."}</p>{selectedUser.hobby&&<p>Hobby: {selectedUser.hobby}</p>}{selectedUser.public_email&&<p>Email: {selectedUser.public_email}</p>}{selectedUser.address&&<p>Address: {selectedUser.address}</p>}{selectedUser.school&&<p>School / Institute: {selectedUser.school}</p>}{selectedUser.company&&<p>Company: {selectedUser.company}</p>}{selectedUser.hometown&&<p>Hometown: {selectedUser.hometown}</p>}</div>{user&&<div className="profile-actions">{selectedRelationship?.status==="accepted"?<button className="secondary" disabled>✓ Friends</button>:selectedRelationship?.status==="pending"&&selectedRelationship.sender_id===user.id?<button className="secondary" disabled>Request sent</button>:selectedRelationship?.status==="pending"&&selectedRelationship.receiver_id===user.id?<button className="primary" onClick={()=>answerRequest(selectedRelationship.id,"accepted")}>Accept request</button>:<button className="primary" onClick={()=>sendFriendRequest(selectedUser.id)}><UserPlus size={16}/> Add friend</button>}{selectedRelationship?.status==="accepted"&&<button className="secondary" onClick={()=>startChat(selectedUser.id)}><MessageCircle size={16}/> Message</button>}<button className="secondary" onClick={()=>blockedUsers.some(x=>x.blocked_id===selectedUser.id)?unblock(selectedUser.id):block(selectedUser.id)}>{blockedUsers.some(x=>x.blocked_id===selectedUser.id)?"Unblock":"Block"}</button></div>}</div></section><div className="profile-stats"><span><b>{selectedCounts.friends}</b> Friends</span></div>{selectedUser.is_locked&&!isFriend(selectedUser.id)?<div className="profile-locked"><Lock/> This profile is locked. Add this person as a friend to see their posts.</div>:<div className="posts-list">{[...selectedUserPosts.map(p=>({...p,_kind:"post"})),...selectedUserReels.map(r=>({...r,_kind:"reel",content:r.caption||"",media_urls:r.video_url?[r.video_url]:[]}))].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).map(item=>item._kind==="reel"?<article className="post-card profile-reel-card" key={`profile-reel-${item.id}`}><header className="post-head"><Avatar src={selectedUser.avatar_url} name={selectedUser.full_name} verified={selectedUser.is_verified}/><div className="post-author"><strong>{selectedUser.full_name||"SynMeet member"} {selectedUser.is_verified&&<BadgeCheck className="verified-badge"/>}</strong><span>{fmt(item.created_at)} · Reel</span></div></header>{item.caption&&<p className="post-text">{item.caption}</p>}<button className="profile-reel-preview" onClick={()=>openReel(item.id)}><video src={item.video_url} muted playsInline preload="metadata"/><span><Play size={18}/> Watch Reel · {item.view_count||0} views</span></button><button className="secondary profile-reel-delete" onClick={()=>deleteReel(item.id)}><Trash2 size={15}/> Delete Reel</button></article>:<PostCard key={`profile-post-${item.id}`} post={{...item,author:selectedUser}} context={postCardContext}/>)}{!selectedUserPosts.length&&!selectedUserReels.length&&<div className="empty-state"><Users/><h3>No posts or videos yet</h3></div>}</div>}</>}</>}
      {page==="Friends"&&<><div className="page-heading"><h1>Friends</h1><p>Find people and manage requests.</p></div><div className="section-card"><h3>Friend requests {incoming.length>0&&<span className="friend-request-count">{incoming.length}</span>}</h3>{incoming.length?incoming.map(r=><div className="person-row" key={r.id}><button className="profile-open-avatar" onClick={()=>openUserProfile(r.sender_id)}><Avatar name={r.sender?.full_name} src={r.sender?.avatar_url}/></button><div className="person-info"><b><button className="author-link" onClick={()=>openUserProfile(r.sender_id)}>{r.sender?.full_name||"SynMeet member"}</button></b><small>@{r.sender?.username||"member"}</small></div><button className="primary" onClick={()=>answerRequest(r.id,"accepted")}>Accept</button><button className="danger-button friend-request-delete" title="Delete friend request" onClick={()=>answerRequest(r.id,"rejected")}><Trash2 size={15}/> Delete</button></div>):<p className="muted">No pending requests.</p>}</div><div className="section-card"><h3>People you may know</h3>{people.filter(p=>!blockedUsers.some(b=>b.blocked_id===p.id)&&!blockedByUsers.includes(p.id)).map(p=><div className="person-row" key={p.id}><button className="profile-open-avatar" onClick={()=>openUserProfile(p.id)}><Avatar src={p.avatar_url} name={p.full_name} verified={p.is_verified}/></button><div className="person-info"><b><button className="author-link" onClick={()=>openUserProfile(p.id)}>{p.full_name}</button> {p.is_verified&&<BadgeCheck className="verified-badge"/>}</b><small>@{p.username||"member"}</small></div><button className="primary" onClick={()=>sendFriendRequest(p.id)}><UserPlus size={15}/> {relationshipFor(p.id)?.status==="pending"&&relationshipFor(p.id)?.sender_id===user?.id?"Request sent":"Add friend"}</button>{!isFriend(p.id)&&<button className="secondary" onClick={()=>follow(p.id)}>{following.includes(p.id)?"Following":"Follow"}</button>}{isFriend(p.id)&&<button className="secondary" onClick={()=>startChat(p.id)}>Message</button>}</div>)}{!people.length&&<p className="muted">Use search above to find people.</p>}</div><div className="section-card"><h3>Your friends</h3>{myFriends.map(f=>{const fid=f.sender_id===user?.id?f.receiver_id:f.sender_id;const fp=friendProfiles[fid]||{};return <div className="person-row" key={f.id}><button className="profile-open-avatar" onClick={()=>openUserProfile(fid)}><span className="avatar-online-wrap"><Avatar src={fp.avatar_url} name={fp.full_name}/>{onlineUserIds.has(fid)&&<i className="online-dot"/>}</span></button><div className="person-info"><b><button className="author-link" onClick={()=>openUserProfile(fid)}>{fp.full_name||"SynMeet member"}</button></b><small>@{fp.username||"member"}</small></div><button className="secondary" onClick={()=>openUserProfile(fid)}>View profile</button></div>;})}{!myFriends.length&&<p className="muted">Your accepted friends will appear here.</p>}</div></>}
      {page==="Explore"&&<><div className="page-heading"><h1>Search & Explore</h1></div><div className="section-card"><h3>People</h3>{people.filter(p=>!blockedUsers.some(b=>b.blocked_id===p.id)&&!blockedByUsers.includes(p.id)).map(p=><div className="person-row" key={p.id}><button className="profile-open-avatar" onClick={()=>openUserProfile(p.id)}><Avatar src={p.avatar_url} name={p.full_name} verified={p.is_verified}/></button><div className="person-info"><b><button className="author-link" onClick={()=>openUserProfile(p.id)}>{p.full_name}</button> {p.is_verified&&<BadgeCheck className="verified-badge"/>}</b><small>@{p.username||"member"}</small></div>{relationshipFor(p.id)?.status==="accepted"?<button className="secondary" disabled>Friends</button>:relationshipFor(p.id)?.status==="pending"&&relationshipFor(p.id)?.sender_id===user?.id?<button className="secondary" disabled>Request sent</button>:relationshipFor(p.id)?.status==="pending"?<button className="primary" onClick={()=>answerRequest(relationshipFor(p.id).id,"accepted")}>Confirm</button>:<button className="primary" onClick={()=>sendFriendRequest(p.id)}>Add friend</button>}{isFriend(p.id)&&<button className="secondary" onClick={()=>startChat(p.id)}>Message</button>}<button className="secondary" onClick={()=>block(p.id)}>Block</button></div>)}</div><div className="posts-list">{filteredPosts.map(p=><PostCard key={p.id} post={p} context={postCardContext}/>)}</div></>}
      {page==="Saved"&&<><div className="page-heading"><h1>Saved posts & Reels</h1></div><div className="posts-list">{posts.filter(p=>savedIds.includes(p.id)).map(p=><PostCard key={p.id} post={p} context={postCardContext}/>)}
      {reels.filter(r=>savedReelIds.includes(r.id)).map(r=><div className="post-card saved-reel-card" key={`saved-reel-${r.id}`}><div className="post-head"><Avatar src={r.author?.avatar_url} name={r.author?.full_name}/><div className="post-author"><strong>{r.author?.full_name||"SynMeet member"}</strong><span>Saved Reel</span></div></div><video src={r.video_url} controls playsInline style={{width:"100%",maxHeight:560,background:"#000",borderRadius:10}}/><div className="post-actions"><button onClick={()=>openReel(r.id)}><Play size={17}/> Open Reel</button><button className="active" onClick={()=>saveReel(r.id)}><Bookmark size={17}/> Saved</button></div></div>)}
      </div>{!savedIds.length&&!savedReelIds.length&&<div className="empty-state"><Bookmark/><h3>No saved posts or Reels yet</h3></div>}</>}
      {page==="Notifications"&&<><div className="page-heading notification-heading"><h1>Notifications</h1><div className="notification-tools">{unread>0&&<button className="read-all-button" onClick={markAllRead}>Read all</button>}{notifications.length>0&&!notificationDeleteMode&&<button className="notification-delete-toggle" onClick={()=>{setNotificationDeleteMode(true);setSelectedNotificationIds([]);}}>Delete</button>}{notificationDeleteMode&&<><button className="read-all-button" onClick={()=>setSelectedNotificationIds(selectedNotificationIds.length===notifications.length?[]:notifications.map(n=>n.id))}>{selectedNotificationIds.length===notifications.length?"Deselect all":"Select all"}</button><button className="notification-delete-toggle" disabled={!selectedNotificationIds.length||deletingNotifications} onClick={deleteSelectedNotifications}>{deletingNotifications?"Deleting…":`Delete selected (${selectedNotificationIds.length})`}</button><button className="secondary" onClick={()=>{setNotificationDeleteMode(false);setSelectedNotificationIds([]);}}>Cancel</button></>}</div></div><div className="notification-list">{notifications.map(n=><div className={`notification-item ${!n.is_read?"unread":""}`} key={n.id}>{notificationDeleteMode&&<input className="notification-select" type="checkbox" aria-label="Select notification" checked={selectedNotificationIds.includes(n.id)} onChange={()=>toggleNotificationSelection(n.id)}/>}<button className="notification-open" onClick={()=>openNotification(n)}><span className="notification-symbol"><Bell/></span><span><strong>{n.message}</strong><small>{fmt(n.created_at)}</small></span>{!n.is_read&&<i>New</i>}</button></div>)}</div>{!notifications.length&&<div className="empty-state">No notifications yet.</div>}</>}
      {page==="Messages"&&<><div className="page-heading messenger-page-heading"><h1>{privateUnlocked?"Private chat":"Messenger"}</h1><div className="messenger-head-actions">{privateUnlocked&&<button className="secondary" onClick={()=>{setPrivateUnlocked(false);setActiveConversation(null);loadConversations();go("Messages");}}>Back</button>}<button className="messenger-more-button" onClick={()=>setMessengerMenu(v=>!v)}>•••</button>{messengerMenu&&<div className="messenger-more-menu"><button onClick={()=>{setGroupCreateOpen(true);setMessengerMenu(false);}}>Create group</button><button onClick={()=>{setPrivateUnlocked(true);setActiveConversation(null);setMessages([]);setMessengerMenu(false);go("Messages");loadConversations();}}>Private chat</button></div>}</div></div><div className={`messenger-layout ${activeConversation?"chat-is-open":"chat-list-open"}`}><aside className="conversation-list"><div className="messenger-chat-search"><Search size={17}/><input type="text" value={messengerSearch} onChange={e=>setMessengerSearch(e.target.value)} placeholder={privateUnlocked?"Search private chats…":"Search chats or people…"} aria-label="Search chats or people"/>{messengerSearch&&<button type="button" onClick={()=>setMessengerSearch("")} aria-label="Clear search">×</button>}</div>{privateUnlocked&&<div className="private-chat-list-head"><b>Private chat</b><button className="primary" onClick={()=>{setPrivateSelected([]);setPrivateSelectOpen(true);}}>+</button></div>}{!privateUnlocked&&<div className="messenger-thoughts"><b>Thoughts</b><div className="messenger-thought-row"><button className="messenger-thought-person" onClick={()=>go("Thought")}><span className="thought-avatar-wrap"><Avatar size={48} src={profile?.avatar_url} name={displayName}/><ThoughtBubble id={user.id} own compact/></span><small>Your thought</small></button>{myFriends.map(f=>{const fid=f.sender_id===user?.id?f.receiver_id:f.sender_id;const fp=friendProfiles[fid]||{};return <button className="messenger-thought-person" key={`thought-${fid}`} onClick={()=>openUserProfile(fid)}><span className="thought-avatar-wrap"><span className="avatar-online-wrap messenger-thought-avatar"><Avatar size={48} src={fp.avatar_url} name={fp.full_name}/>{onlineUserIds.has(fid)&&<i className="online-dot"/>}</span>{thoughtFor(fid)?.thought_text&&<span className="friend-thought-bubble" style={{background:thoughtFor(fid)?.background_color||"#fff",color:thoughtTextColor(thoughtFor(fid)?.background_color)}}>{thoughtFor(fid).thought_text}</span>}</span><small>{(fp.full_name||"Friend").split(" ")[0]}</small></button>;})}</div></div>}{conversations.filter(c=>{const q=messengerSearch.trim().toLocaleLowerCase();if(!q)return true;const otherId=c.member_ids?.find(id=>id!==user?.id)||"";return [c.title,c.other_profile?.full_name,c.other_profile?.username,otherId].some(value=>String(value||"").toLocaleLowerCase().includes(q));}).map(c=><div className={`conversation-item ${activeConversation===c.id?"selected":""}`} key={c.id} onContextMenu={e=>{if(privateUnlocked){e.preventDefault();openPrivateAction(c,false);}}} onTouchStart={()=>{if(privateUnlocked)startPrivateLongPress(c);}} onTouchMove={cancelPrivateLongPress} onTouchEnd={cancelPrivateLongPress} onTouchCancel={cancelPrivateLongPress}><button className="conversation-open" onClick={()=>{cancelPrivateLongPress();if(suppressPrivateOpen.current){suppressPrivateOpen.current=false;return;}setActiveConversation(c.id);loadMessages(c.id);}}><span className="avatar-online-wrap"><Avatar name={c.is_group?(c.title||"Group"):(blockedUsers.some(x=>x.blocked_id===c.member_ids?.find(id=>id!==user?.id))||blockedByUsers.includes(c.member_ids?.find(id=>id!==user?.id))?"SynMeet user":(c.title||c.other_profile?.full_name))} src={c.is_group?c.group_avatar_url:(blockedUsers.some(x=>x.blocked_id===c.member_ids?.find(id=>id!==user?.id))||blockedByUsers.includes(c.member_ids?.find(id=>id!==user?.id))?null:c.other_profile?.avatar_url)}/>{onlineUserIds.has(c.member_ids?.find(id=>id!==user?.id))&&<i className="online-dot"/>}</span><span className="conversation-identity"><b>{!c.is_group&&(blockedUsers.some(x=>x.blocked_id===c.member_ids?.find(id=>id!==user?.id))||blockedByUsers.includes(c.member_ids?.find(id=>id!==user?.id)))?"SynMeet user":(c.title||c.other_profile?.full_name||"Conversation")}</b><small>{!c.is_group&&(blockedUsers.some(x=>x.blocked_id===c.member_ids?.find(id=>id!==user?.id))||blockedByUsers.includes(c.member_ids?.find(id=>id!==user?.id)))?"SynMeet user":`@${c.other_profile?.username||c.member_ids?.find(id=>id!==user?.id)?.slice(0,8)||"member"}`}{mutedConversationIds.includes(c.id)?" · Muted":""}</small>{c.latest_message_preview&&<small className="conversation-last-message">{c.latest_message_sender===user?.id?"You: ":""}{c.latest_message_preview.startsWith("[[synmeet-image]]")?"📷 Photo":c.latest_message_preview.startsWith("[[synmeet-video]]")?"🎥 Video":c.latest_message_preview.slice(0,75)}</small>}{(c.unread_count||0)>0&&<em className="chat-unread-label">{c.unread_count>4?"4+ new messages":String(c.unread_count)}</em>}</span></button><button className="chat-delete" title={privateUnlocked?"Private chat options":"Chat options"} onClick={()=>privateUnlocked?openPrivateAction(c):setChatAction(chatAction?.id===c.id?null:c)}>{privateUnlocked?"•••":<MoreHorizontal size={19}/>}</button>{!privateUnlocked&&chatAction?.id===c.id&&<div className="chat-action-menu"><button onClick={()=>{setChatAction(null);hideConversation(c.id);}}>Delete chat</button>{!c.is_group&&<button onClick={()=>{setChatAction(null);const other=c.member_ids?.find(id=>id!==user?.id);blockedUsers.some(x=>x.blocked_id===other)?unblock(other):block(other);}}>{blockedUsers.some(x=>x.blocked_id===c.member_ids?.find(id=>id!==user?.id))?"Unblock":"Block"}</button>}<button onClick={()=>toggleChatMute(c.id)}>{mutedConversationIds.includes(c.id)?"Unmute":"Mute"}</button></div>}</div>)}{!conversations.filter(c=>{const q=messengerSearch.trim().toLocaleLowerCase();if(!q)return true;const otherId=c.member_ids?.find(id=>id!==user?.id)||"";return [c.title,c.other_profile?.full_name,c.other_profile?.username,otherId].some(value=>String(value||"").toLocaleLowerCase().includes(q));}).length&&(privateUnlocked?<div className="private-chat-empty"><button type="button" className="private-chat-plus" onClick={()=>{setPrivateSelected([]);setPrivateSelectOpen(true);}}>＋</button><b>No private chats yet</b><small>{messengerSearch?"No matching private chats.":"Tap + to add a friend."}</small></div>:<p className="muted">{messengerSearch?"No chats or profiles match your search.":"Start a chat from a person's profile or search results."}</p>)}</aside><section className="chat-panel">{activeConversation?<><header className="chat-conversation-head"><button type="button" className="chat-back-button" onClick={()=>{setActiveConversation(null);setMessages([]);setShowMessageEmoji(false);}}><ChevronDown size={18}/> Back</button><button className="chat-title-button" onClick={()=>{if(conversations.find(c=>c.id===activeConversation)?.is_group)setGroupDetailsOpen(true);}}><Avatar size={36} src={conversations.find(c=>c.id===activeConversation)?.is_group?conversations.find(c=>c.id===activeConversation)?.group_avatar_url:(blockedUsers.some(x=>x.blocked_id===conversations.find(c=>c.id===activeConversation)?.member_ids?.find(id=>id!==user?.id))||blockedByUsers.includes(conversations.find(c=>c.id===activeConversation)?.member_ids?.find(id=>id!==user?.id))?null:conversations.find(c=>c.id===activeConversation)?.other_profile?.avatar_url)} name={blockedUsers.some(x=>x.blocked_id===conversations.find(c=>c.id===activeConversation)?.member_ids?.find(id=>id!==user?.id))||blockedByUsers.includes(conversations.find(c=>c.id===activeConversation)?.member_ids?.find(id=>id!==user?.id))?"SynMeet user":(conversations.find(c=>c.id===activeConversation)?.title||conversations.find(c=>c.id===activeConversation)?.other_profile?.full_name)}/></button><div><button className="chat-title-text" onClick={()=>{if(conversations.find(c=>c.id===activeConversation)?.is_group)setGroupDetailsOpen(true);}}><b>{!conversations.find(c=>c.id===activeConversation)?.is_group&&(blockedUsers.some(x=>x.blocked_id===conversations.find(c=>c.id===activeConversation)?.member_ids?.find(id=>id!==user?.id))||blockedByUsers.includes(conversations.find(c=>c.id===activeConversation)?.member_ids?.find(id=>id!==user?.id)))?"SynMeet user":(conversations.find(c=>c.id===activeConversation)?.title||conversations.find(c=>c.id===activeConversation)?.other_profile?.full_name||"Conversation")}</b></button><small>{conversations.find(c=>c.id===activeConversation)?.is_group?"Group conversation":(blockedUsers.some(x=>x.blocked_id===conversations.find(c=>c.id===activeConversation)?.member_ids?.find(id=>id!==user?.id))||blockedByUsers.includes(conversations.find(c=>c.id===activeConversation)?.member_ids?.find(id=>id!==user?.id))?"SynMeet user":`ID: ${conversations.find(c=>c.id===activeConversation)?.member_ids?.find(id=>id!==user?.id)||"member"}`)}</small></div><>{!conversations.find(c=>c.id===activeConversation)?.is_group&&<button type="button" className="chat-call-button" style={{display:"inline-flex",alignItems:"center",justifyContent:"center",flex:"0 0 42px",width:42,height:42,minWidth:42,minHeight:42,visibility:"visible",opacity:1,position:"relative",zIndex:5,borderRadius:999,border:"1px solid var(--border,#d1d5db)",background:"var(--card,#fff)",color:"var(--text,#1877f2)"}} onClick={()=>startVoiceCall(activeConversation)} disabled={!!voiceCall||blockedUsers.some(x=>x.blocked_id===conversations.find(c=>c.id===activeConversation)?.member_ids?.find(id=>id!==user?.id))||blockedByUsers.includes(conversations.find(c=>c.id===activeConversation)?.member_ids?.find(id=>id!==user?.id))} title="Start voice call" aria-label="Start voice call"><Phone size={19}/></button>}<span className={`chat-active-dot ${onlineUserIds.has(conversations.find(c=>c.id===activeConversation)?.member_ids?.find(id=>id!==user?.id))?"online":""}`}/></></header><div ref={chatMessagesRef} className={`chat-messages chat-theme-${currentChatTheme.type||"default"}`} style={{...(currentChatTheme.type==="image"&&currentChatTheme.image?{backgroundImage:`linear-gradient(#ffffffb8,#ffffffb8),url(${currentChatTheme.image})`,backgroundSize:"cover",backgroundPosition:"center"}:currentChatTheme.background?{background:currentChatTheme.background}:{}),...(currentChatTheme.bubble?{"--chat-bubble-custom":currentChatTheme.bubble}:{})}}>{messages.filter(m=>!(m.deleted_for||[]).includes(user?.id)).map(m=>{const isDeleted=!!m.deleted_at;const isPhoto=!isDeleted&&m.content?.startsWith("[[synmeet-image]]");const isVideo=!isDeleted&&m.content?.startsWith("[[synmeet-video]]");const photoUrl=isPhoto?m.content.slice("[[synmeet-image]]".length):"";const videoUrl=isVideo?m.content.slice("[[synmeet-video]]".length):"";const isShared=!isDeleted&&m.content?.startsWith("[[synmeet-share:");const isVoiceCall=!isDeleted&&m.content?.startsWith("[[synmeet-voice-call]]");let voiceRecord=null;let voiceDurationText="";if(isVoiceCall){try{voiceRecord=JSON.parse(m.content.slice("[[synmeet-voice-call]]".length));if(voiceRecord?.durationSeconds!=null){const seconds=Math.max(0,voiceRecord.durationSeconds);voiceDurationText=`${String(Math.floor(seconds/60)).padStart(2,"0")}:${String(seconds%60).padStart(2,"0")}`;}else if(voiceRecord?.connectedAt&&voiceRecord?.endedAt){const seconds=Math.max(0,Math.floor((voiceRecord.endedAt-voiceRecord.connectedAt)/1000));voiceDurationText=`${String(Math.floor(seconds/60)).padStart(2,"0")}:${String(seconds%60).padStart(2,"0")}`;}}catch{}}return <div key={m.id} className={`chat-bubble ${m.sender_id===user?.id?"mine":""}`} onContextMenu={e=>{if(!isDeleted){e.preventDefault();setMessageAction(m);}}} onTouchStart={e=>{if(!isDeleted){const id=window.setTimeout(()=>setMessageAction(m),550);e.currentTarget.dataset.longPress=String(id);}}} onTouchEnd={e=>{const id=e.currentTarget.dataset.longPress;if(id)window.clearTimeout(Number(id));}}>{isDeleted?<i>This message was deleted.</i>:isVoiceCall&&voiceRecord?<div className="chat-voice-call-event" style={{minWidth:210,display:"flex",flexDirection:"column",gap:7,padding:"4px 2px"}}><div style={{display:"flex",alignItems:"center",gap:9}}><span style={{width:36,height:36,borderRadius:99,display:"grid",placeItems:"center",background:"#1877f2",color:"white",flex:"0 0 36px"}}><Phone size={17}/></span><span><b style={{display:"block"}}>{m.sender_id===user?.id?"Voice Call":"Call from "}</b><small>{m.sender_id===user?.id?(voiceRecord.peerName||"SynMeet member"):(voiceRecord.callerName||"SynMeet member")} {m.sender_id!==user?.id?`· ID: ${voiceRecord.callerId||m.sender_id}`:""}</small></span></div><b style={{fontSize:13}}>{voiceRecord.status==="no_response"?"No response":voiceRecord.status==="declined"?"Call declined":voiceRecord.status==="connected"||voiceRecord.status==="completed"?`Voice call${voiceDurationText?` · ${voiceDurationText}`:""}`:"Calling…"}</b>{m.sender_id!==user?.id&&<button type="button" className="secondary" style={{alignSelf:"flex-start",padding:"6px 10px",fontSize:12}} onClick={()=>startVoiceCall(m.conversation_id)}>Tap to call back</button>}</div>:isPhoto?<button type="button" className="chat-media-preview" onClick={()=>setMediaViewer({type:"image",url:photoUrl})}><img className="chat-message-photo" src={photoUrl} alt="Photo message" loading="lazy"/></button>:isVideo?<button type="button" className="chat-media-preview" onClick={()=>setMediaViewer({type:"video",url:videoUrl})}><video className="chat-message-video" src={videoUrl} muted playsInline preload="metadata"/><span>▶ Open video</span></button>:isShared?<button type="button" className="chat-shared-content" onClick={()=>openSharedMessage(m.content)}>{m.content.includes(":reel:")?"▶ Reel shared with you":"▣ Post shared with you"}<small>Tap to view</small></button>:m.content?.startsWith("Shared a post with you: ")||m.content?.startsWith("Shared a Reel with you: ")?<button type="button" className="chat-shared-content" onClick={()=>{const url=m.content.split(": ").slice(1).join(": ");window.open(url,"_blank","noopener,noreferrer");}}>{m.content.split(": ")[0]}<small>Open shared link</small></button>:m.content}<small>{fmt(m.created_at)}{m.sender_id===user?.id&&<span className={`message-seen-tick ${m.seen_by_recipient?"seen":""}`} aria-label={m.seen_by_recipient?"Seen":"Sent"} title={m.seen_by_recipient?"Seen":"Sent"}>{m.seen_by_recipient?<><i>✓</i><i>✓</i></>:<i>✓</i>}</span>}</small></div>;})}</div>{friendIsTyping&&<div className="chat-typing-indicator" aria-live="polite"><span className="typing-dots"><i/><i/><i/></span><small>Typing…</small></div>}{(()=>{const chat=conversations.find(c=>c.id===activeConversation);const otherId=chat?.member_ids?.find(id=>id!==user?.id);const blockedByMe=blockedUsers.some(x=>x.blocked_id===otherId);const blockedMe=blockedByUsers.includes(otherId);return blockedByMe||blockedMe?<div className="chat-blocked-notice"><b>{blockedByMe?"You blocked this user":"You can’t message this user"}</b><span>{blockedByMe?"Tap to unblock":"This user has blocked you."}</span>{blockedByMe&&<button className="primary" onClick={()=>unblock(otherId)}>Unblock</button>}</div>:<form className="chat-compose" onSubmit={sendMessage}><button type="button" className="emoji-toggle" onClick={()=>setShowMessageEmoji(v=>!v)} aria-label="Choose emoji" title="Emoji"><Smile/></button><button type="button" className="chat-theme-toggle" onClick={()=>setChatThemeOpen(true)} aria-label="Change chat theme" title="Change chat theme">🌸</button><button type="button" className="chat-photo-toggle" onClick={()=>chatImageInput.current?.click()} aria-label="Send photo" title="Send photo"><ImageIcon/></button><input ref={chatImageInput} type="file" accept="image/*,video/*" hidden onChange={e=>{const f=e.target.files?.[0];if(f){if(f.type.startsWith("video/"))sendChatVideo(f);else sendChatPhoto(f);}e.target.value="";}}/><input value={messageText} onChange={e=>handleMessageTyping(e.target.value)} placeholder="Write a message…"/><button className="primary" disabled={!messageText.trim()}><Send size={17}/></button>{showMessageEmoji&&<div className="chat-emoji-panel"><div className="chat-emoji-heading">All emojis <span>{ALL_CHAT_EMOJIS.length.toLocaleString()} available</span></div><div className="chat-emoji-categories">{EMOJI_CATEGORIES.map(category=><section className="chat-emoji-category" key={category.name}><b>{category.name}</b><div className="chat-emoji-grid">{category.items.map((x,i)=><button type="button" key={`${category.name}-${x}-${i}`} title={x} onClick={()=>setMessageText(v=>v+x)}>{x}</button>)}</div></section>)}</div></div>}</form>;})()}</>:null}</section></div></>}
      {page==="Groups"&&<><div className="page-heading groups-page-heading"><h1>Groups</h1><button className="primary" onClick={()=>{setGroupCreateOpen(true);setGroupNameDraft("");setGroupSelected([]);setGroupAvatarFile(null);}}>＋ Create group</button></div><div className="section-card"><h3>Your group chats</h3>{conversations.filter(c=>c.is_group).map(c=><button className="person-row" key={c.id} onClick={()=>{setActiveConversation(c.id);loadMessages(c.id);go("Messages");}}><Avatar src={c.group_avatar_url} name={c.title}/><b>{c.title}</b></button>)}{!conversations.some(c=>c.is_group)&&<p className="muted">No group chats yet. Create your first group.</p>}</div></>}
      {page==="ReelComposer"&&<><div className="page-heading"><button className="secondary" onClick={()=>setPage("Reels")}><ArrowLeft size={17}/> Back</button><h1>Add Reel</h1></div><section className="section-card reel-composer-card"><div className="reel-composer-head"><h2>Add Reel</h2><button type="button" className="secondary" onClick={()=>reelInput.current?.click()}><Plus size={17}/> Choose video</button></div>{reelPreviewUrl?<video className="reel-composer-preview" src={reelPreviewUrl} controls playsInline/>:<button type="button" className="reel-composer-picker" onClick={()=>reelInput.current?.click()}><Video size={38}/><strong>Select a video to add as Reel</strong><span>MP4, WEBM or MOV</span></button>}<div className="reel-caption-controls"><label>Add Caption<textarea value={reelCaption} onChange={e=>setReelCaption(e.target.value)} maxLength={2200} rows={3} placeholder="Write a caption for your Reel…"/></label><label>Font<select value={reelCaptionFont} onChange={e=>setReelCaptionFont(e.target.value)}><option value="default">Default</option><option value="serif">Serif</option><option value="rounded">Rounded</option><option value="mono">Mono</option></select></label></div>{reelCaption&&<div className={`post-text post-font-${reelCaptionFont} reel-caption-preview`}>{reelCaption}</div>}<div className="reel-composer-actions"><button type="button" className="secondary" onClick={()=>{setReelFile(null);setReelCaption("");setPage("Reels");}}>Cancel</button><button type="button" className="primary" disabled={!reelFile||reelPublishing} onClick={addReel}>{reelPublishing?"Publishing…":"Publish Reel"}</button></div></section></>}
      {page==="Reels"&&<><div className="page-heading"><h1>Reels {offlineModeActive&&<small>· Offline mode</small>}</h1>{isOnline&&<button className="primary" onClick={openReelComposer}><Plus/> Add Reel</button>}</div><div className="reels-feed" ref={reelsFeedRef} style={{width:"100%",maxWidth:"100%",minWidth:0,overflowY:"auto",overscrollBehaviorY:"contain",scrollSnapType:"y mandatory"}} onScroll={e=>{const el=e.currentTarget;if(!reelFeedLoadLock.current&&el.scrollTop+el.clientHeight>=el.scrollHeight-180&&el.scrollHeight>el.clientHeight){reelFeedLoadLock.current=true;setReelRounds(v=>v+1);window.setTimeout(()=>{reelFeedLoadLock.current=false;},700);}}}>{selectedPostVideo&&<div className="reels-feed-item" key={`post-video-${selectedPostVideo.id}`} style={{width:"100%",maxWidth:"100%",minWidth:0}}><PostVideoReelScreen post={selectedPostVideo} context={{...postCardContext,deletePost,savePost,sharePost,addPostToStory,openUserProfile}}/></div>}{Array.from({length:reelRounds+1},(_,round)=>visibleFeedReels.map((r,index)=><div className="reels-feed-item" key={`${r.id}-${round}-${index}`} data-reel-id={r.id} style={{width:"100%",maxWidth:"100%",minWidth:0}}><ReelScreen reel={r} userId={user?.id} offlineModeEnabled={offlineModeEnabled} isOnline={isOnline} onOpenProfile={openUserProfile} onError={setError} onDelete={deleteReel} onShare={openShare} onNotify={notify} actorName={displayName} saved={savedReelIds.includes(r.id)} onSave={saveReel} onAddToStory={addPostToStory}/></div>)).flat()}{!visibleFeedReels.length&&!selectedPostVideo&&<div className="empty-state">No reels yet. Create the first one.</div>}</div></>}
      {page==="Memories"&&<><div className="page-heading"><h1>Memories</h1></div><div className="empty-state"><Clock/><h3>On This Day</h3><p>Memories will appear here when older posts exist.</p></div></>}
      {page==="Dashboard"&&<><div className="page-heading"><h1>Your dashboard</h1></div><div className="section-card"><h3>Post performance</h3>{dashboard.map(p=><div className="dashboard-row" key={p.id}><span>{p.kind||"Post"}: {(p.content||"Media post").slice(0,90)}</span><b><BarChart3 size={16}/> {p.view_count||0} views</b></div>)}{!dashboard.length&&<p className="muted">No post insights yet.</p>}</div></>}
      {page==="ShareApp"&&<><div className="page-heading"><button className="secondary" onClick={()=>go("Settings")}><ArrowLeft size={17}/> Back</button><h1>Share SynMeet</h1></div><section className="section-card share-app-card"><h2>Share this app to your friends</h2><p>Invite your friends to join SynMeet.</p><div className="share-app-link-row"><input readOnly value="https://syn-meet.vercel.app/"/><button className="primary" onClick={async()=>{try{await navigator.clipboard.writeText("https://syn-meet.vercel.app/");setPublishToast("Link copied!");window.setTimeout(()=>setPublishToast(""),2500);}catch{setError("Copy failed. Please select and copy the link.");}}}>Copy</button></div></section></>}
      {page==="AdminPanel"&&isSynMeetAdmin&&<><div className="page-heading admin-heading"><button className="secondary" onClick={()=>go("Settings")}><ArrowLeft size={17}/> Back</button><div><h1><UserCog/> User Details</h1><p>SynMeet accounts · {adminUsers.length} users</p></div><button className="secondary" onClick={adminLoadUsers} disabled={adminBusy}>Refresh</button></div><div className="section-card admin-user-list">{adminUsers.map(person=><button className="admin-user-row" key={person.id} onClick={()=>adminOpenUser(person)}><Avatar size={42} src={person.avatar_url} name={person.full_name}/><span><b>{person.full_name||"SynMeet member"} {person.is_verified&&<BadgeCheck className="verified-badge"/>}</b><small>@{person.username||"member"}</small><small className="admin-user-id">ID: {person.id}</small></span><span className="admin-user-status">{person.is_restricted?"Restricted":"Active"}</span></button>)}{!adminUsers.length&&<p className="muted">{adminBusy?"Loading users…":"No users found."}</p>}</div></>}
      {page==="AdminUser"&&isSynMeetAdmin&&adminTarget&&<><div className="page-heading admin-heading"><button className="secondary admin-back-button" onClick={()=>go("AdminPanel")}><ArrowLeft size={17}/> Back</button><div><h1>User Details</h1><p>{adminTarget.full_name||"SynMeet member"}</p></div></div><div className="section-card admin-target-card"><Avatar size={64} src={adminTarget.avatar_url} name={adminTarget.full_name}/><h2>{adminTarget.full_name||"SynMeet member"} {adminTarget.is_verified&&<BadgeCheck className="verified-badge"/>}</h2><p>@{adminTarget.username||"member"}</p><code>{adminTarget.id}</code><p className="admin-friendship-status">{(adminDetails?.friends||[]).some(friend=>friend.id===user?.id)?<><span className="status-dot online-dot"/> You are friends with this user</>:"You are not friends with this user"}</p><div className="admin-actions">{adminTarget.is_verified?<button className="secondary" onClick={adminUndoVerify} disabled={adminBusy}><BadgeCheck size={17}/> Undo verified badge</button>:<button className="primary" onClick={adminVerify} disabled={adminBusy}><BadgeCheck size={17}/> Give verified badge</button>}<button className="secondary" onClick={()=>go("AdminReport")}><Flag size={17}/> Report account</button>{adminTarget.is_restricted?<button className="primary" onClick={adminUnrestrict} disabled={adminBusy}><Unlock size={17}/> Unrestrict account</button>:<button className="danger-button" onClick={adminRestrict} disabled={adminBusy}><Ban size={17}/> Restrict account</button>}</div><p className="muted">Account status: {adminTarget.is_restricted?"Restricted":"Active"}</p></div><section className="section-card admin-details-section"><h3><Users size={18}/> Friends</h3>{adminBusy&&!adminDetails?<p className="muted">Loading user details…</p>:<><p className="muted">{adminDetails?.friends?.length||0} accepted friends</p><div className="admin-friend-list">{(adminDetails?.friends||[]).map(friend=><button type="button" className="admin-friend-row" key={friend.id} onClick={()=>setAdminExpandedFriendId(current=>current===friend.id?null:friend.id)} aria-expanded={adminExpandedFriendId===friend.id}><Avatar size={38} src={friend.avatar_url} name={friend.full_name}/><span><b>{friend.full_name||"SynMeet member"}</b><small>@{friend.username||"member"}</small>{adminExpandedFriendId===friend.id&&<small className="admin-friend-id">ID: {friend.id}</small>}</span><span className="admin-friend-expand">{adminExpandedFriendId===friend.id?"−":"+"}</span></button>)}{!adminDetails?.friends?.length&&<p className="muted">No accepted friends found.</p>}</div></>}</section></>}
      {page==="AdminReport"&&adminTarget&&<><div className="page-heading admin-heading"><button className="secondary" onClick={()=>go("AdminUser")}><ArrowLeft size={17}/> Back</button><div><h1><Flag/> Report account</h1><p>Choose the issue found on this account.</p></div></div><div className="section-card admin-report-card">{["Unusual posting activity","Spam or repeated messages","Impersonation or fake identity","Harassment or bullying","Misleading or harmful information","Suspicious account activity","Inappropriate profile information","Other unusual activity"].map(reason=><label className="admin-report-option" key={reason}><input type="radio" name="admin-report" checked={adminReportReason===reason} onChange={()=>setAdminReportReason(reason)}/><span>{reason}</span></label>)}<button className="primary wide" onClick={adminSubmitReport} disabled={adminBusy}>Submit report</button></div></>}
      {page==="Settings"&&<><div className="page-heading"><h1>Settings & Privacy</h1></div><div className="section-card settings-main-card"><h3>Account</h3><p>{user?.email}</p>{isSynMeetAdmin&&<button className="primary admin-settings-entry" onClick={adminLoadUsers}><UserCog size={18}/> User Details</button>}<button className="secondary" onClick={async()=>{const {error:e}=await supabase.auth.resetPasswordForEmail(user.email);if(e)setError(e.message);else alert("Password reset email sent.");}}>Send password reset email</button><label className="inline-check"><input type="checkbox" checked={privacy} onChange={async e=>{setPrivacy(e.target.checked);const {error:er}=await supabase.from("profiles").update({is_private:e.target.checked}).eq("id",user.id);if(er)setError(er.message);}}/> Private profile</label><button className="secondary" onClick={()=>setDark(v=>!v)}>{dark?<Sun/>:<Moon/>} Toggle dark mode</button>
      <label className="inline-check"><input type="checkbox" checked={offlineModeEnabled} onChange={e=>{setOfflineModeEnabled(e.target.checked);localStorage.setItem("synmeet_offline_mode",String(e.target.checked));if(!e.target.checked)setOfflineModeActive(false);}}/> Offline mode <small>Save Reels you watch for offline viewing</small></label>
      <label className="inline-check"><input type="checkbox" checked={activityLimitEnabled} onChange={e=>{setActivityLimitEnabled(e.target.checked);localStorage.setItem("synmeet_activity_limit",String(e.target.checked));}}/> Activity time reminder (1 hour)</label><label className="setting-row"><Languages/> Language <select value={language} onChange={async e=>{setLanguage(e.target.value);const {error:er}=await supabase.from("profiles").update({language:e.target.value}).eq("id",user.id);if(er)setError(er.message);}}><option value="en">English</option><option value="bn">বাংলা</option></select></label><button className="secondary" onClick={()=>go("ShareApp")}><Share2 size={17}/> Share this app to your friends</button><button className="secondary" onClick={installApp}><Download/> Install SynMeet</button><button className="secondary" onClick={loadDashboard}><BarChart3/> Your dashboard</button><div className="settings-account-switch"><h3>Switch account</h3>{savedAccounts.filter(a=>a.id!==user?.id).length>0?savedAccounts.filter(a=>a.id!==user?.id).map(a=><button className="saved-account-option" key={a.id} onClick={()=>switchToAccount(a)}><span className="saved-account-avatar">{initials(a.name||a.email)}</span><span><b>{a.name||"SynMeet account"}</b><small>{a.email}</small></span><ChevronDown size={16}/></button>):<p className="muted">No other account added yet.</p>}<button className="secondary add-account-button" onClick={addAnotherAccount}><UserPlus size={17}/> Add another account</button></div><button className="secondary settings-logout" onClick={logout}><LogOut size={17}/> Log out</button></div><div className="section-card synmeet-plus"><h2><Crown/> SynMeet+</h2><p>Want more ways to connect? Explore premium features.</p><div className="plus-features"><span><BadgeCheck/> Verification eligibility</span><span><Smile/> Emoji picker</span><span><Sparkles/> Liquid glass themes</span><span><Download/> App icon options</span><span><Users/> More connection tools</span></div><button className="primary earn-button" onClick={()=>setShowEarn(true)}>Earn</button></div><div className="section-card"><h3>Blocked accounts</h3>{blockedUsers.map(b=><div className="blocked-row" key={b.blocked_id}><span>{b.blocked_id}</span><button className="secondary" onClick={()=>unblock(b.blocked_id)}>Unblock</button></div>)}{!blockedUsers.length&&<p className="muted">No blocked accounts.</p>}</div></>}
    </main></div>
    {storyComposerOpen&&<div className="post-editor-overlay" role="dialog" aria-modal="true" onMouseDown={e=>{if(e.target===e.currentTarget)setStoryComposerOpen(false);}}><section className="story-composer-modal"><header className="post-editor-head"><h2>Create story</h2><button type="button" className="modal-x" onClick={()=>setStoryComposerOpen(false)}><X/></button></header><div className={`story-compose-preview bg-${storyBackground}`}>{storyFile?storyFile.type.startsWith("video/")?<video src={URL.createObjectURL(storyFile)} controls playsInline/>:<img src={URL.createObjectURL(storyFile)} alt="Story preview"/>:<p>{storyText||"Share a moment with your friends"}</p>}</div><textarea value={storyText} onChange={e=>setStoryText(e.target.value)} maxLength={500} placeholder="Write text for your story…"/><div className="story-compose-tools"><label className="upload-label"><ImageIcon size={18}/> Photo<input hidden type="file" accept="image/*" onChange={e=>setStoryFile(e.target.files?.[0]||null)}/></label><label className="upload-label"><Video size={18}/> Video<input hidden type="file" accept="video/mp4,video/webm,video/quicktime" onChange={e=>setStoryFile(e.target.files?.[0]||null)}/></label><select value={storyBackground} onChange={e=>setStoryBackground(e.target.value)}><option value="blue">Blue</option><option value="sunset">Sunset</option><option value="mint">Mint</option><option value="lavender">Lavender</option><option value="dark">Dark</option></select></div>{storyFile&&<button type="button" className="secondary" onClick={()=>setStoryFile(null)}>Remove media</button>}<button className="primary wide" disabled={storyPosting||(!storyText.trim()&&!storyFile)} onClick={()=>addStory(storyFile)}>{storyPosting?"Sharing…":"Share to story"}</button></section></div>}
    {composerOpen&&<div className="post-editor-overlay" role="dialog" aria-modal="true" onMouseDown={e=>{if(e.target===e.currentTarget)setComposerOpen(false);}}>
      <form className="post-editor-modal" onSubmit={publish}>
        <header className="post-editor-head"><h2>Create post</h2><button type="button" className="modal-x" onClick={()=>setComposerOpen(false)} aria-label="Close"><X/></button></header>
        <div className="post-editor-user"><Avatar src={profile?.avatar_url} name={displayName} verified={profile?.is_verified}/><div><strong>{displayName}</strong><select value={audience} onChange={e=>setAudience(e.target.value)}><option value="public">🌐 Public</option><option value="friends">👥 Friends</option><option value="private">🔒 Only me</option></select></div></div>
        <div className={`text-post-preview bg-${textBackground} font-${textFont}`}><textarea ref={postTextarea} className="post-editor-text" style={{fontFamily:CAPTION_FONT_FAMILIES[textFont]||CAPTION_FONT_FAMILIES.default,fontSize:20,lineHeight:1.4}} value={postText} onChange={e=>updatePostText(e.target.value)} placeholder="What's on your mind? Use @ to mention a friend" autoFocus/>
        {mentionQuery!==null&&<div className="mention-suggestions" style={{position:"relative",zIndex:5,background:"var(--card,#fff)",border:"1px solid var(--border,#ddd)",borderRadius:10,maxHeight:180,overflowY:"auto",marginTop:6}}>{myFriends.map(f=>f.sender_id===user.id?f.receiver_id:f.sender_id).filter(id=>{const fp=friendProfiles[id]||{};return `${fp.full_name||""} ${fp.username||""}`.toLowerCase().includes(mentionQuery.toLowerCase());}).slice(0,8).map(id=>{const fp=friendProfiles[id]||{};return <button type="button" key={id} onClick={()=>insertMention(id)} style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:9,border:0,background:"transparent",textAlign:"left",cursor:"pointer"}}><Avatar size={30} src={fp.avatar_url} name={fp.full_name}/><span><b>{fp.full_name||"Friend"}</b><small style={{display:"block",opacity:.7}}>@{fp.username||"member"}</small></span></button>;})}</div>}</div>
        {postFiles.length>0&&<div className="editor-preview-grid">{postFiles.map((file,i)=>file.type.startsWith("image/")?<div className="editor-preview" key={i}><img src={previewUrls[i]||""} alt="Selected upload" style={{filter:filterCss[postFilter]}}/><button type="button" onClick={()=>setPostFiles(files=>files.filter((_,n)=>n!==i))}><X size={15}/></button></div>:<div className="editor-video-preview" key={i}><Video size={20}/>{file.name}</div>)}</div>}
        <div className="text-style-panel"><label>Text background <select value={textBackground} onChange={e=>setTextBackground(e.target.value)}><option value="plain">Plain</option><option value="blue">Blue</option><option value="sunset">Sunset</option><option value="mint">Mint</option><option value="lavender">Lavender</option><option value="dark">Dark</option></select></label><label>Font <select value={textFont} onChange={e=>setTextFont(e.target.value)}><option value="default">1. Classic</option><option value="serif">2. Serif</option><option value="rounded">3. Rounded</option><option value="mono">4. Monospace</option><option value="elegant">5. Elegant</option><option value="modern">6. Modern</option><option value="bold">7. Bold Display</option><option value="handwritten">8. Handwritten</option></select></label></div>
        <div className="filter-panel"><strong>Photo filters</strong><div className="filter-options">{Object.entries(filterOptions).map(([key,label])=><button type="button" key={key} className={postFilter===key?"selected":""} onClick={()=>setPostFilter(key)}><span className={`filter-swatch filter-${key}`}>Aa</span>{label}</button>)}</div></div>
        <div className="post-editor-tools"><label className="upload-label"><ImageIcon size={19}/> Add photos/videos<input ref={postInput} hidden type="file" accept="image/*,video/mp4,video/webm,video/quicktime" multiple onChange={e=>setPostFiles(Array.from(e.target.files||[]).slice(0,10))}/></label><input className="feeling-input" value={feeling} onChange={e=>setFeeling(e.target.value)} placeholder="Feeling / activity"/></div>
        <button className="primary post-editor-publish" disabled={posting||(!postText.trim()&&!postFiles.length)}>{posting?"Publishing…":"Publish"}</button>
      </form>
    </div>}
    <nav className="mobile-bottom-nav"><button className={page==="Home"?"active":""} onClick={()=>go("Home")}><Home/><span>{t("Home","হোম")}</span></button><button className={page==="Reels"?"active":""} onClick={()=>go("Reels")}><Play/><span>{t("Reels","রিলস")}</span></button><button className="mobile-add" onClick={()=>setAddMenuOpen(v=>!v)}><Plus/><span>{t("Add","যোগ")}</span></button><button className={page==="Messages"?"active":""} onClick={()=>{setActiveConversation(null);setMessages([]);go("Messages");}}><span className="mobile-nav-icon-wrap"><MessageCircle/>{unreadMessageChats>0&&<em className="mobile-nav-badge">{unreadMessageChats}</em>}</span><span>{t("Chat","চ্যাট")}</span></button><button className={page==="Profile"?"active":""} onClick={()=>user?go("Profile"):openAuth("login")}><UserRound/><span>{t("Profile","প্রোফাইল")}</span></button></nav>
    <input ref={storyInput} hidden type="file" accept="image/*,video/mp4" onChange={e=>addStory(e.target.files?.[0])}/>
    <input ref={videoInput} hidden type="file" accept="video/mp4,video/webm,video/quicktime" onChange={e=>{const f=e.target.files?.[0];if(f){setPostFiles([f]);setPostText("");go("Home");setComposerOpen(true);}}}/>
    <input ref={reelInput} hidden type="file" accept="video/mp4,video/webm,video/quicktime" onChange={e=>{const f=e.target.files?.[0];if(f)setReelFile(f);e.target.value="";}}/>
    {highlightPicker&&<div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&setHighlightPicker(false)}><section className="policy-card"><button className="modal-x" onClick={()=>setHighlightPicker(false)}><X/></button><h2>Select a story for highlights</h2>{stories.filter(st=>st.user_id===user?.id).map(st=><button className="highlight-choice" key={st.id} onClick={()=>addHighlight(st)}><img src={st.media_url} alt=""/><span>{fmt(st.created_at)}</span><Plus/></button>)}{!stories.some(st=>st.user_id===user?.id)&&<p className="muted">You have no active stories to highlight.</p>}</section></div>}
    {activeStoryIndex!==null&&stories[activeStoryIndex]&&<div className="story-viewer" role="dialog" aria-modal="true" onClick={()=>setActiveStoryIndex(null)}>
      <div className="story-viewer-card" onClick={e=>e.stopPropagation()}>
        <div className="story-progress-track"><span key={stories[activeStoryIndex].id} className={`story-progress-fill ${stories[activeStoryIndex].media_type==="video"?"story-video-progress":""}`}/></div>
        <div className="story-viewer-head"><strong>{stories[activeStoryIndex].user_id===user?.id?"Your story":`${stories[activeStoryIndex].author?.full_name||"SynMeet member"}${stories[activeStoryIndex].author?.username?` · @${stories[activeStoryIndex].author.username}`:""}`}</strong><div className="story-head-actions">{stories[activeStoryIndex].user_id===user?.id&&<button onClick={()=>deleteStory(stories[activeStoryIndex])} aria-label="Delete story" title="Delete story"><Trash2/></button>}<button onClick={()=>setActiveStoryIndex(null)} aria-label="Close story"><X/></button></div></div>
        <div className="story-viewer-media">
          {stories[activeStoryIndex].media_type==="text"?<div className={`story-text-card bg-${stories[activeStoryIndex].text_background||"plain"}`}>{stories[activeStoryIndex].text_content}</div>:stories[activeStoryIndex].media_type==="video"?<video src={stories[activeStoryIndex].media_url} autoPlay playsInline controls onEnded={()=>setActiveStoryIndex(index=>index===null?null:(index+1<stories.length?index+1:null))} onError={e=>{e.currentTarget.style.display="none";}}/>:<img src={stories[activeStoryIndex].media_url} alt="Story" onError={e=>retryStoryImage(stories[activeStoryIndex],e)}/>}
          <button className="story-hit story-hit-left" aria-label="Previous story" onClick={()=>moveStory(-1)}/><button className="story-hit story-hit-right" aria-label="Next story" onClick={()=>moveStory(1)}/>
          <div className="story-reactions">{["❤️","😂","😮","😢","👍"].map(emoji=><button key={emoji} className={storyReaction===emoji?"chosen":""} onClick={()=>reactToStory(stories[activeStoryIndex],emoji)}>{emoji}</button>)}</div>
          {storyReaction&&<span className="story-reaction-feedback">{storyReaction} Reaction selected</span>}
        </div>
        <div className="story-viewer-foot"><span>{activeStoryIndex+1} / {stories.length}</span>{stories[activeStoryIndex].user_id===user?.id?<span className="story-views-count"><Eye size={15}/> {storyViewCounts[stories[activeStoryIndex].id]||0} views</span>:<span>Tap right side for next story</span>}</div>
      </div>
    </div>}
    {updateReady&&<div className="overlay update-overlay"><section className="update-card"><div className={`rocket-wrap ${updating?"launching":""}`}><Rocket/></div><h2>{updating?"Updating SynMeet…":"Update available"}</h2><p>{updating?"Installing the latest improvements.":"A new SynMeet update is ready."}</p>{updating?<><div className="update-progress"><span/></div>{updateDone&&<strong>Congratulations, SynMeet updated!</strong>}</>:<button className="primary wide" onClick={applyUpdate}>Update now</button>}</section></div>}
    {shareTarget&&<div className="overlay share-overlay" role="dialog" aria-modal="true" onMouseDown={e=>{if(e.target===e.currentTarget&&!shareSending)setShareTarget(null);}}><section className="share-modal"><header><h2>Share {shareTarget.kind}</h2><button className="modal-x" onClick={()=>setShareTarget(null)} disabled={shareSending}><X/></button></header><p className="muted">Choose friends to send this {shareTarget.kind} to.</p><div className="share-friend-list">{myFriends.map(f=>{const fid=f.sender_id===user?.id?f.receiver_id:f.sender_id;const fp=friendProfiles[fid]||{};const checked=shareRecipients.includes(fid);return <button type="button" className={`share-friend-row ${checked?"selected":""}`} key={fid} onClick={()=>toggleShareRecipient(fid)}><Avatar size={38} src={fp.avatar_url} name={fp.full_name}/><span><b>{fp.full_name||"SynMeet member"}</b><small>@{fp.username||"member"}</small></span><i className="share-check">{checked?"✓":""}</i></button>;})}{!myFriends.length&&<p className="muted">You have no friends to share with yet.</p>}</div><div className="share-link-row"><input readOnly value={shareTarget.url}/><button type="button" className="secondary share-copy-icon" aria-label="Copy link" title="Copy link" onClick={async()=>{try{await navigator.clipboard.writeText(shareTarget.url);setPublishToast("Link copied!");window.setTimeout(()=>setPublishToast(""),2500);}catch{setError("Could not copy link. Please copy it manually.");}}}><Copy size={18}/></button></div><button type="button" className={`share-send-button ${shareRecipients.length?"ready":""}`} disabled={!shareRecipients.length||shareSending} onClick={sendSharedContent}>{shareSending?"Sending…":`Send${shareRecipients.length?` (${shareRecipients.length})`:""}`}</button></section></div>}
    {messageAction&&<div className="overlay" onClick={()=>setMessageAction(null)}><section className="message-action-sheet" onClick={e=>e.stopPropagation()}><button onClick={()=>deleteChatMessage(false)}>Delete for me</button>{messageAction.sender_id===user?.id&&<button className="danger-text" onClick={()=>deleteChatMessage(true)}>Delete for everyone</button>}<button className="secondary" onClick={()=>setMessageAction(null)}>Cancel</button></section></div>}
    {privateAction&&<div className="overlay" onClick={()=>{setPrivateAction(null);suppressPrivateOpen.current=false;}}><section className="message-action-sheet private-chat-action-menu" onClick={e=>e.stopPropagation()}><b>{privateAction.title||privateAction.other_profile?.full_name||"Private chat"}</b><button className="danger-text" onClick={()=>removePrivateConversation(privateAction.id)}>Remove from private chat</button><button className="secondary" onClick={()=>{setPrivateAction(null);suppressPrivateOpen.current=false;}}>Cancel</button></section></div>}
    {chatThemeOpen&&<div className="overlay chat-theme-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setChatThemeOpen(false);}}>
      <section className="auth-modal messenger-modal chat-theme-modal" role="dialog" aria-modal="true" aria-label="Change chat appearance">
        <button className="modal-close" onClick={()=>setChatThemeOpen(false)} aria-label="Close"><X/></button>
        <div className="chat-theme-modal-heading"><span className="chat-theme-kicker">PERSONALIZE CONVERSATION</span><h2>Chat appearance</h2><p className="muted">Make this conversation feel yours.</p></div>
        <section className="chat-theme-choice-section">
          <div className="chat-theme-section-heading"><span className="chat-theme-section-icon">✦</span><div><h3>Chat Theme</h3><p>Change the background of your conversation.</p></div></div>
          <div className="chat-theme-grid">{[
            {name:"Default",background:"var(--surface)",type:"default"},
            {name:"Ocean",background:"linear-gradient(135deg,#d9f1ff,#8bbcff,#557de8)",type:"gradient"},
            {name:"Sunset",background:"linear-gradient(135deg,#ffe0c2,#ff9a9e,#f857a6)",type:"gradient"},
            {name:"Lavender",background:"linear-gradient(135deg,#f3e8ff,#c4b5fd,#8b5cf6)",type:"gradient"},
            {name:"Mint",background:"linear-gradient(135deg,#d8f8e8,#6ee7b7,#14b8a6)",type:"gradient"},
            {name:"Berry",background:"linear-gradient(135deg,#fbcfe8,#d8b4fe,#a855f7)",type:"gradient"},
            {name:"Night",background:"linear-gradient(135deg,#172554,#334155,#64748b)",type:"gradient"},
            {name:"Sand",background:"linear-gradient(135deg,#fff0cc,#e7c99c,#c08457)",type:"gradient"},
            {name:"Aurora",background:"linear-gradient(135deg,#a7f3d0,#67e8f9,#a78bfa)",type:"gradient"},
            {name:"Neon",background:"linear-gradient(135deg,#312e81,#7c3aed,#ec4899)",type:"gradient"},
            {name:"Rose",background:"linear-gradient(135deg,#fff1f2,#fda4af,#e11d48)",type:"gradient"},
            {name:"Forest",background:"linear-gradient(135deg,#dcfce7,#86efac,#15803d)",type:"gradient"},
            {name:"Ice",background:"linear-gradient(135deg,#ecfeff,#a5f3fc,#38bdf8)",type:"gradient"},
            {name:"Peach",background:"linear-gradient(135deg,#ffedd5,#fdba74,#fb7185)",type:"gradient"},
            {name:"Galaxy",background:"linear-gradient(135deg,#1e1b4b,#6d28d9,#db2777)",type:"gradient"},
            {name:"Lemon",background:"linear-gradient(135deg,#fef9c3,#fde047,#f59e0b)",type:"gradient"}
          ].map(theme=><button type="button" key={theme.name} className={`chat-theme-swatch ${currentChatTheme.name===theme.name||(theme.type==="default"&&currentChatTheme.type==="default")?"selected":""}`} onClick={()=>{chooseChatTheme(theme);}}><span style={{background:theme.background}}/><b>{theme.name}</b></button>)}</div>
          <div className="chat-theme-image-row"><div><b>Use your own theme image</b><small>Image only · up to 5 MB</small></div><label className="chat-theme-upload">＋ Add image<input type="file" accept="image/*" hidden onChange={e=>{uploadChatThemeImage(e.target.files?.[0]);e.target.value="";}}/></label></div>
          {currentChatTheme.type==="image"&&<button type="button" className="secondary wide" onClick={()=>chooseChatTheme({type:"default",image:null})}>Remove theme image</button>}
        </section>
        <section className="chat-bubble-theme-section">
          <div className="chat-theme-section-heading"><span className="chat-theme-section-icon bubble-icon">◉</span><div><h3>Chat Bubble</h3><p>Choose the colour of your sent message bubbles.</p></div></div>
          <div className="chat-bubble-theme-grid">{[
            {name:"Default",value:"",preview:"linear-gradient(135deg,#eaf2ff,#dceaff)"},
            {name:"Ocean Blue",value:"linear-gradient(135deg,#dbeafe,#60a5fa)",preview:"linear-gradient(135deg,#dbeafe,#60a5fa)"},
            {name:"Royal Purple",value:"linear-gradient(135deg,#ede9fe,#a78bfa)",preview:"linear-gradient(135deg,#ede9fe,#a78bfa)"},
            {name:"Cotton Pink",value:"linear-gradient(135deg,#fce7f3,#f9a8d4)",preview:"linear-gradient(135deg,#fce7f3,#f9a8d4)"},
            {name:"Mint",value:"linear-gradient(135deg,#d1fae5,#6ee7b7)",preview:"linear-gradient(135deg,#d1fae5,#6ee7b7)"},
            {name:"Sunset",value:"linear-gradient(135deg,#fed7aa,#fb7185)",preview:"linear-gradient(135deg,#fed7aa,#fb7185)"},
            {name:"Sky",value:"linear-gradient(135deg,#bae6fd,#60a5fa)",preview:"linear-gradient(135deg,#bae6fd,#60a5fa)"},
            {name:"Dark",value:"linear-gradient(135deg,#334155,#64748b)",preview:"linear-gradient(135deg,#334155,#64748b)"},
            {name:"Coral",value:"linear-gradient(135deg,#ffedd5,#fb7185)",preview:"linear-gradient(135deg,#ffedd5,#fb7185)"},
            {name:"Emerald",value:"linear-gradient(135deg,#a7f3d0,#059669)",preview:"linear-gradient(135deg,#a7f3d0,#059669)"},
            {name:"Violet",value:"linear-gradient(135deg,#ddd6fe,#7c3aed)",preview:"linear-gradient(135deg,#ddd6fe,#7c3aed)"},
            {name:"Lemon",value:"linear-gradient(135deg,#fef9c3,#facc15)",preview:"linear-gradient(135deg,#fef9c3,#facc15)"},
            {name:"Aqua",value:"linear-gradient(135deg,#cffafe,#06b6d4)",preview:"linear-gradient(135deg,#cffafe,#06b6d4)"},
            {name:"Berry",value:"linear-gradient(135deg,#f5d0fe,#c026d3)",preview:"linear-gradient(135deg,#f5d0fe,#c026d3)"},
            {name:"Peach",value:"linear-gradient(135deg,#ffedd5,#fdba74)",preview:"linear-gradient(135deg,#ffedd5,#fdba74)"},
            {name:"Graphite",value:"linear-gradient(135deg,#cbd5e1,#475569)",preview:"linear-gradient(135deg,#cbd5e1,#475569)"}
          ].map(option=><button type="button" key={option.name} className={`chat-bubble-swatch ${(currentChatTheme.bubble||"")===option.value?"selected":""}`} onClick={()=>chooseChatBubble(option.value)}><span style={{background:option.preview}}/><b>{option.name}</b></button>)}</div>
        </section>
        <p className="chat-theme-note">Your chat theme and bubble colour are saved separately for this conversation.</p>
      </section>
    </div>}
    {groupCreateOpen&&<div className="overlay"><section className="auth-modal messenger-modal"><button className="modal-close" onClick={()=>setGroupCreateOpen(false)}><X/></button><h2>Create group</h2><input value={groupNameDraft} onChange={e=>setGroupNameDraft(e.target.value)} placeholder="Add group name"/><label className="group-avatar-upload">Add group profile picture<input type="file" accept="image/*" onChange={e=>setGroupAvatarFile(e.target.files?.[0]||null)}/></label><div className="group-friend-select">{[...myFriends].sort((a,b)=>{const aid=a.sender_id===user.id?a.receiver_id:a.sender_id;const bid=b.sender_id===user.id?b.receiver_id:b.sender_id;return (friendProfiles[aid]?.full_name||"Friend").localeCompare(friendProfiles[bid]?.full_name||"Friend",undefined,{sensitivity:"base"});}).map(f=>{const id=f.sender_id===user.id?f.receiver_id:f.sender_id;const fp=friendProfiles[id]||{};return <label className="group-friend-option" key={id}><span className="group-friend-identity"><Avatar size={38} src={fp.avatar_url} name={fp.full_name}/><span className="group-friend-name"><b>{fp.full_name||"Friend"}</b><small>@{fp.username||"member"}</small></span></span><input type="checkbox" checked={groupSelected.includes(id)} onChange={e=>setGroupSelected(v=>e.target.checked?[...v,id]:v.filter(x=>x!==id))}/></label>;})}</div><button className="primary wide" onClick={createMessengerGroup} disabled={!groupNameDraft.trim()||!groupSelected.length}>Done</button></section></div>}
    {mediaViewer&&<div className="overlay media-viewer-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setMediaViewer(null);}}><section className="media-viewer"><button className="modal-x" onClick={()=>setMediaViewer(null)}><X/></button>{mediaViewer.type==="image"?<img src={mediaViewer.url} alt="Full size message"/>:<video src={mediaViewer.url} controls autoPlay playsInline/>}</section></div>}
    {groupDetailsOpen&&<div className="overlay"><section className="auth-modal messenger-modal"><button className="modal-close" onClick={()=>setGroupDetailsOpen(false)}><X/></button><button className="secondary" onClick={()=>setGroupDetailsOpen(false)}>Back</button><h2>Group settings</h2>{(()=>{const c=conversations.find(x=>x.id===activeConversation);const admin=c?.created_by===user?.id;return <><button className="secondary wide" disabled={!admin} onClick={()=>{const n=prompt("Change group name",c?.title||"");if(n)groupManage("rename",n);}}>Change group name</button><label className="group-avatar-upload">Change group profile picture<input type="file" accept="image/*" disabled={!admin} onChange={async e=>{const f=e.target.files?.[0];if(f){const url=await uploadMedia("posts",f);groupManage("avatar",url);}}}/></label><div className="group-friend-select">{(c?.member_ids||[]).map(id=><div className="group-member-row" key={id}><span>{id===user.id?"You":friendProfiles[id]?.full_name||id}{id===c?.created_by&&<small className="group-admin-label">Admin</small>}</span>{admin&&id!==user.id&&<button className="danger-text" onClick={()=>{if(confirm("Remove this member from the group?"))groupManage("remove_member",null,id);}}>Remove</button>}</div>)}</div><button className="secondary wide" onClick={()=>{if(confirm("Leave this group?"))groupManage("leave");}}>Leave group</button>{admin&&<button className="danger-button wide" onClick={()=>{if(confirm("Delete this group for everyone?"))groupManage("delete");}}>Delete group</button>}</>;})()}</section></div>}
    {privateSelectOpen&&<div className="overlay"><section className="auth-modal messenger-modal"><button className="modal-close" onClick={()=>setPrivateSelectOpen(false)}><X/></button><h2>Select private chats</h2>{myFriends.filter(f=>{const id=f.sender_id===user.id?f.receiver_id:f.sender_id;return !conversations.some(c=>c.member_ids?.includes(id));}).map(f=>{const id=f.sender_id===user.id?f.receiver_id:f.sender_id;return <label className="private-friend-row" key={id}><input type="checkbox" checked={privateSelected.includes(id)} onChange={e=>setPrivateSelected(v=>e.target.checked?[...v,id]:v.filter(x=>x!==id))}/><Avatar size={34} src={friendProfiles[id]?.avatar_url} name={friendProfiles[id]?.full_name}/><span>{friendProfiles[id]?.full_name||id}<small>@{friendProfiles[id]?.username||"member"}</small></span></label>;})}<button className="primary wide" onClick={addPrivateConversation}>Done</button><button className="secondary wide" onClick={()=>setPrivateSelectOpen(false)}>Cancel</button></section></div>}
    {policyOpen&&user&&<div className="overlay policy-overlay"><section className="policy-card"><div className="policy-icon"><ShieldCheck/></div><h2>SynMeet Safety & Community Policy</h2><p>Before using SynMeet, please agree to use the platform respectfully and lawfully.</p><ul><li>Do not post illegal, abusive, hateful, threatening or harmful content.</li><li>Respect other people's privacy and intellectual property.</li><li>Do not harass, impersonate, spam or share another person's private information.</li><li>Report content that breaks these rules.</li></ul><p className="muted">You must accept this policy before posting, creating stories/reels or sending messages.</p><button className="primary wide" disabled={policyBusy} onClick={acceptPolicy}>{policyBusy?"Saving…":"I agree and continue"}</button></section></div>}
    {showEarn&&<div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&setShowEarn(false)}><section className="policy-card earn-card"><button className="modal-x" onClick={()=>setShowEarn(false)}><X/></button><Crown size={36}/><h2>SynMeet+ monthly</h2><strong className="earn-price">$1 <small>/ month</small></strong><p>Premium experience, additional themes and connection features.</p><p>For more details, inbox:</p><a href="mailto:shoebrahmanmahid@gmail.com">shoebrahmanmahid@gmail.com</a><small className="muted">This is an information screen. No payment is collected in this version.</small></section></div>}
    {friendsModalOpen&&<div className="overlay friends-modal-overlay" role="dialog" aria-modal="true" onMouseDown={e=>{if(e.target===e.currentTarget)setFriendsModalOpen(false);}}><section className="friends-modal"><header><div><h2>Your friends</h2><p>{myFriends.length} friends</p></div><button className="modal-x" onClick={()=>setFriendsModalOpen(false)}><X/></button></header><label className="friends-search"><Search size={18}/><input value={friendSearch} onChange={e=>setFriendSearch(e.target.value)} placeholder="Search friend name or ID…"/></label><div className="friends-modal-list">{myFriends.filter(f=>{const id=f.sender_id===user?.id?f.receiver_id:f.sender_id;const fp=friendProfiles[id]||{};const q=friendSearch.trim().toLowerCase();return !q||`${fp.full_name||""} ${fp.username||""} ${id}`.toLowerCase().includes(q);}).map(f=>{const id=f.sender_id===user?.id?f.receiver_id:f.sender_id;const fp=friendProfiles[id]||{};return <div className="friend-manage-row" key={f.id}><Avatar src={fp.avatar_url} name={fp.full_name}/><button type="button" className="friend-manage-info friend-profile-link" onClick={()=>{setFriendsModalOpen(false);openUserProfile(id);}} title="Open profile"><b>{fp.full_name||"SynMeet member"}</b><small>@{fp.username||"member"}</small><small className="friend-id-text">ID: {id}</small></button><button className="secondary" onClick={()=>removeFriend(f)}>Remove</button><button className="danger-button" onClick={()=>{if(window.confirm("Block this account? It will also be removed from your friends.")){block(id);setFriendsModalOpen(false);}}}>Block</button></div>;})}{!myFriends.length&&<p className="muted">You have no friends yet.</p>}{myFriends.length>0&&!myFriends.some(f=>{const id=f.sender_id===user?.id?f.receiver_id:f.sender_id;const fp=friendProfiles[id]||{};return `${fp.full_name||""} ${fp.username||""} ${id}`.toLowerCase().includes(friendSearch.trim().toLowerCase());})&&<p className="muted">No friends match that search.</p>}</div></section></div>}
    {welcomeStep>=0&&user&&<div className="overlay welcome-overlay" role="dialog" aria-modal="true"><section className="welcome-card"><div className="welcome-brand"><picture className="synmeet-theme-logo"><img src={dark?synmeetDarkLogo:synmeetLogo} alt="SynMeet"/></picture><span>Welcome to SynMeet</span></div><div className="welcome-pages">{[0,1,2].map(i=><span key={i} className={welcomeStep===i?"active":""}/>)}</div>{welcomeStep===0?<><div className="welcome-feature-icon"><Globe size={36}/></div><h2>Connect around the world</h2><p>Discover people, build friendships and stay connected with a growing community.</p><div className="welcome-feature-list"><span><UsersRound/> Find friends and send requests</span><span><MessageCircle/> Free one-to-one chat</span></div></>:welcomeStep===1?<><div className="welcome-feature-icon"><Play size={36}/></div><h2>Share every moment</h2><p>Post photos, share videos and enjoy Reels from people you connect with.</p><div className="welcome-feature-list"><span><ImageIcon/> Posts, stories and memories</span><span><Heart/> Reactions, comments and sharing</span></div></>:<><div className="welcome-feature-icon"><Sparkles size={36}/></div><h2>A fresh, friendly experience</h2><p>Enjoy a clean modern interface with easy navigation, privacy controls and useful tools.</p><div className="welcome-feature-list"><span><ShieldCheck/> Privacy and account controls</span><span><Zap/> Simple and user-friendly design</span></div></>}<div className="welcome-actions">{welcomeStep<2?<button className="primary" onClick={()=>setWelcomeStep(v=>Math.min(2,v+1))}>Next <ChevronDown size={16}/></button>:<button className="primary" onClick={finishWelcome}>Start <Rocket size={16}/></button>}<button className="welcome-skip" onClick={finishWelcome}>Skip</button></div></section></div>}

    <style>{`.chat-conversation-head{display:flex!important;align-items:center!important;gap:8px!important}.chat-call-button{display:inline-flex!important;align-items:center!important;justify-content:center!important;flex:0 0 42px!important;width:42px!important;height:42px!important;min-width:42px!important;min-height:42px!important;visibility:visible!important;opacity:1!important;position:relative!important;z-index:10!important;border-radius:50%!important;}`}</style>
    <audio ref={voiceRemoteAudioRef} autoPlay playsInline className="voice-remote-audio"/>
    {showActivityLimit&&<div className="overlay" role="dialog" aria-modal="true" style={{position:"fixed",inset:0,zIndex:100000,display:"grid",placeItems:"center",background:"rgba(0,0,0,.72)",padding:20}}><section className="section-card" style={{width:"min(440px,100%)",textAlign:"center",padding:28}}><div style={{fontSize:38}}>⏱️</div><h2>You reached your today's limit.</h2><p>You've spent one hour on SynMeet. Take a break if you need one.</p><button className="secondary wide" onClick={()=>setActivityReminder(1)}>Remind me in 1 hour</button><button className="secondary wide" onClick={()=>setActivityReminder(2)}>Remind me in 2 hours</button><button className="primary wide" onClick={ignoreActivityLimitToday}>Ignore limits for today</button><button className="secondary wide" onClick={()=>{setActivityLimitIgnored(true);setShowActivityLimit(false);}}>Exit SynMeet for now</button></section></div>}
    {voiceCall&&<div className="overlay voice-call-overlay" role="dialog" aria-modal="true" aria-label="Voice call" style={{position:"fixed",inset:0,zIndex:99999,width:"100vw",height:"100dvh",display:"grid",placeItems:"center",padding:16,background:"#080d18",color:"#fff"}}>
      <section className="voice-call-card" style={{width:"min(100% - 32px,420px)",textAlign:"center",display:"flex",flexDirection:"column",alignItems:"center",gap:18,padding:"32px 24px",background:"transparent",color:"#fff",boxShadow:"none"}}>
        <Avatar size={104} src={voiceCall.peerAvatar||friendProfiles[voiceCall.peerId]?.avatar_url} name={voiceCall.peerName}/>
        <h2 style={{margin:0,fontSize:26}}>{voiceCall.peerName}</h2>
        <p style={{margin:0,color:"#cbd5e1"}}>ID: {voiceCall.peerUserId||voiceCall.peerId}</p>
        <p style={{margin:0,color:"#dbeafe",fontSize:18}}>{voiceCall.status==="connected"?voiceTimeLabel:voiceCall.status==="incoming"?"Incoming call":voiceCall.status==="ringing"?"Ringing…":voiceCall.status==="calling"?"Calling…":"Connecting…"}</p>
        {voiceCall.status==="incoming"?<div className="voice-call-actions" style={{display:"flex",gap:24,justifyContent:"center"}}><button type="button" className="voice-call-decline" onClick={declineVoiceCall}><PhoneOff/><span>Decline</span></button><button type="button" className="voice-call-accept" onClick={acceptVoiceCall}><Phone/><span>Accept</span></button></div>:<div className="voice-call-actions" style={{display:"flex",gap:24,justifyContent:"center"}}>{voiceCall.status==="connected"&&<button type="button" className={`voice-call-mute ${voiceMuted?"is-muted":""}`} onClick={toggleVoiceMute}>{voiceMuted?<MicOff/>:<Mic/>}<span>{voiceMuted?"Unmute":"Mute"}</span></button>}<button type="button" className="voice-call-decline" onClick={endVoiceCall}><PhoneOff/><span>End call</span></button></div>}
      </section>
    </div>}

    {authOpen&&<AuthModal dark={dark} mode={authMode} setMode={setAuthMode} onClose={()=>setAuthOpen(false)} onSubmit={authSubmit} busy={authBusy} error={authError} message={authMessage} name={authName} setName={setAuthName} email={email} setEmail={setEmail} password={password} setPassword={setPassword} onBack={addAccountFlow?backFromAddAccount:undefined}/> }
  </div>;
}
