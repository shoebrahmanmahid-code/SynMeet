import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Home, Users, MessageCircle, Play, Bell, Search, Plus, Image as ImageIcon,
  Video, Menu, Settings, Compass, Heart, Bookmark, Clock, MoreHorizontal,
  UserRound, X, Send, Share2, Trash2, Edit3, Save, Camera, Sun, Moon,
  LogOut, Smile, Check, Paperclip, ShieldCheck, UserPlus, MessageSquare,
  UsersRound, Lock, Globe, ChevronDown
} from "lucide-react";
import { supabase } from "./lib/supabase";
import synmeetMark from "./assets/hero.png";
import synmeetLogo from "./assets/hero.png";
const NAV = [
  ["Home", Home], ["Friends", Users], ["Messages", MessageCircle],
  ["Reels", Play], ["Notifications", Bell], ["Explore", Compass],
  ["Groups", UsersRound], ["Saved", Bookmark], ["Memories", Clock], ["Settings", Settings]
];
const REACTIONS = ["like", "love", "care", "haha", "wow", "sad", "angry"];
const REACTION_ICON = {like:"👍",love:"❤️",care:"🥰",haha:"😂",wow:"😮",sad:"😢",angry:"😡"};
const fmt = d => d ? new Date(d).toLocaleString([], {dateStyle:"medium",timeStyle:"short"}) : "";
const initials = n => (n || "SynMeet").trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase();

function VerifiedBadge({size=16}) {
  return <svg aria-label="Verified" role="img" width={size} height={size} viewBox="0 0 24 24" style={{display:"inline-block",verticalAlign:"-3px",flexShrink:0}}>
    <path fill="#1877F2" d="M12 1.5l2.25 1.65 2.78-.18 1.2 2.52 2.52 1.2-.18 2.78L22.2 12l-1.63 2.25.18 2.78-2.52 1.2-1.2 2.52-2.78-.18L12 22.2l-2.25-1.63-2.78.18-1.2-2.52-2.52-1.2.18-2.78L1.8 12l1.63-2.25-.18-2.78 2.52-1.2 1.2-2.52 2.78.18z"/>
    <path d="m7.4 12.2 3 3 6.3-6.4" fill="none" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}
function Avatar({src,name,size=42,verified=false}) {
  return <div className="avatar" style={{width:size,height:size,minWidth:size,position:"relative"}}>
    {src ? <img src={src} alt=""/> : <span>{initials(name)}</span>}
    {verified && <span title="Verified" style={{position:"absolute",right:-3,bottom:-3,background:"#fff",borderRadius:"50%",width:Math.max(17,size*.34),height:Math.max(17,size*.34),display:"grid",placeItems:"center"}}><VerifiedBadge size={Math.max(13,size*.29)}/></span>}
  </div>;
}
function AutoPlayVideo({src, className="post-video", style, controls=true}) {
  const videoRef = useRef(null);
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
          // Request audible autoplay. Browsers may block sound until the user interacts.
          video.muted = false;
          const playPromise = video.play();
          if (playPromise?.catch) playPromise.catch(() => {
            // Keep audio enabled; the viewer can start playback with the controls.
          });
        } else {
          video.pause();
        }
      }
    }, { threshold: [0, 0.25, 0.6, 0.85] });
    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [src]);
  return <video ref={videoRef} src={src} controls={controls} playsInline preload="metadata" className={className} style={style}/>;
}

function AuthModal({mode,setMode,onClose,onSubmit,busy,error,message,name,setName,email,setEmail,password,setPassword}) {
  return <div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><section className="auth-modal">
    <button className="modal-x" onClick={onClose}><X/></button><div className="auth-logo">S</div>
    <h2>{mode==="signup"?"Create your SynMeet account":"Welcome back"}</h2><p className="muted">{mode==="signup"?"Join your community.":"Sign in to continue."}</p>
    <form onSubmit={onSubmit}>{mode==="signup"&&<label>Full name<input value={name} onChange={e=>setName(e.target.value)} required maxLength={60}/></label>}
      <label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email"/></label>
      <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={6} autoComplete={mode==="signup"?"new-password":"current-password"}/></label>
      {error&&<p className="error">{error}</p>}{message&&<p className="success">{message}</p>}
      <button className="primary wide" disabled={busy}>{busy?"Please wait…":mode==="signup"?"Create account":"Sign in"}</button></form>
    <p className="auth-switch">{mode==="signup"?"Already registered?":"New to SynMeet?"} <button onClick={()=>setMode(mode==="signup"?"login":"signup")}>{mode==="signup"?"Sign in":"Create account"}</button></p>
  </section></div>;
}

export default function App() {
  const [session,setSession]=useState(null),[authReady,setAuthReady]=useState(false);
  const [showSplash,setShowSplash]=useState(true);
  const [activeStoryIndex,setActiveStoryIndex]=useState(null);
  const [storyReaction,setStoryReaction]=useState("");
  const [storyEditorOpen,setStoryEditorOpen]=useState(false),[storyDraftFile,setStoryDraftFile]=useState(null);
  const [storyDraftText,setStoryDraftText]=useState(""),[storyBackground,setStoryBackground]=useState("linear-gradient(135deg,#1877f2,#8b5cf6)");
  const [storyFilter,setStoryFilter]=useState("none"),[storyFont,setStoryFont]=useState("clean"),[storySaving,setStorySaving]=useState(false);
  const storyPreviewUrl=useMemo(()=>storyDraftFile?URL.createObjectURL(storyDraftFile):"",[storyDraftFile]);
  useEffect(()=>()=>{if(storyPreviewUrl)URL.revokeObjectURL(storyPreviewUrl);},[storyPreviewUrl]);
  const [postBackground,setPostBackground]=useState(""),[postFont,setPostFont]=useState("clean"),[postFilter,setPostFilter]=useState("none");
  const user=session?.user;
  const [page,setPage]=useState("Home"),[menuOpen,setMenuOpen]=useState(false),[dark,setDark]=useState(false);
  const [profile,setProfile]=useState(null),[posts,setPosts]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState("");
  const [search,setSearch]=useState(""),[people,setPeople]=useState([]),[friends,setFriends]=useState([]),[incoming,setIncoming]=useState([]),[outgoing,setOutgoing]=useState([]),[following,setFollowing]=useState([]);
  const [viewedProfile,setViewedProfile]=useState(null),[viewedProfileDetails,setViewedProfileDetails]=useState(null),[viewedProfilePosts,setViewedProfilePosts]=useState([]),[viewedProfileReels,setViewedProfileReels]=useState([]),[viewedProfileLoading,setViewedProfileLoading]=useState(false);
  const [postText,setPostText]=useState(""),[postFiles,setPostFiles]=useState([]),[posting,setPosting]=useState(false),[audience,setAudience]=useState("public"),[feeling,setFeeling]=useState("");
  const [reactions,setReactions]=useState({}),[comments,setComments]=useState({}),[savedIds,setSavedIds]=useState([]),[notifications,setNotifications]=useState([]);
  const [viewCounts,setViewCounts]=useState({}),[viewedStoryIds,setViewedStoryIds]=useState([]);
  const recordedViews=useRef(new Set());
  const [stories,setStories]=useState([]),[reels,setReels]=useState([]),[groups,setGroups]=useState([]),[groupMembers,setGroupMembers]=useState([]);
  const [selectedReelId,setSelectedReelId]=useState(null),[reelLikedIds,setReelLikedIds]=useState([]),[reelCommentText,setReelCommentText]=useState(""),[reelComments,setReelComments]=useState([]);
  const [conversations,setConversations]=useState([]),[activeConversation,setActiveConversation]=useState(null),[messages,setMessages]=useState([]),[messageText,setMessageText]=useState("");
  const [authOpen,setAuthOpen]=useState(false),[authMode,setAuthMode]=useState("login"),[authName,setAuthName]=useState(""),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[authBusy,setAuthBusy]=useState(false),[authError,setAuthError]=useState(""),[authMessage,setAuthMessage]=useState("");
  const [profileEdit,setProfileEdit]=useState(false),[profileName,setProfileName]=useState(""),[username,setUsername]=useState(""),[bio,setBio]=useState(""),[privacy,setPrivacy]=useState(false);
  const [groupName,setGroupName]=useState(""),[groupDescription,setGroupDescription]=useState(""),[groupPrivacy,setGroupPrivacy]=useState("public");
  const [targetEmail,setTargetEmail]=useState("");
  const postInput=useRef(null),storyInput=useRef(null),reelInput=useRef(null),avatarInput=useRef(null),coverInput=useRef(null);
  const displayName=profile?.full_name||user?.user_metadata?.full_name||user?.email||"SynMeet User";

  useEffect(()=>{
    const splashTimer=window.setTimeout(()=>setShowSplash(false),2000);
    return ()=>window.clearTimeout(splashTimer);
  },[]);

  useEffect(()=>{
    if(activeStoryIndex===null) return;
    const timer=window.setTimeout(()=>{
      setActiveStoryIndex(index=>index===null?null:(index+1<stories.length?index+1:null));
      setStoryReaction("");
    },6000);
    return ()=>window.clearTimeout(timer);
  },[activeStoryIndex,stories.length]);

  const openStory=async index=>{
    setStoryReaction("");
    setActiveStoryIndex(index);
    const story=stories[index];
    if(user&&story&&!viewedStoryIds.includes(story.id)){
      setViewedStoryIds(v=>[...v,story.id]);
      const {error:e}=await supabase.from("story_views").insert({story_id:story.id,viewer_id:user.id});
      if(e && !/duplicate|unique/i.test(e.message))setError(e.message);
    }
  };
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
    const p=data||{};setProfileName(p.full_name||user.user_metadata?.full_name||"");setUsername(p.username||"");setBio(p.bio||"");setPrivacy(!!p.is_private);
  },[user?.id]);

  const loadPosts=useCallback(async()=>{
    setLoading(true);
    const {data,error:e}=await supabase.from("posts").select("*").order("created_at",{ascending:false}).limit(100);
    if(e){setError(e.message);setPosts([]);setLoading(false);return;}
    const ids=[...new Set((data||[]).map(p=>p.user_id))];let map={};
    if(ids.length){const {data:ps,error:pe}=await supabase.from("profiles").select("id,full_name,username,avatar_url,is_verified").in("id",ids);if(pe)setError(pe.message);map=Object.fromEntries((ps||[]).map(p=>[p.id,p]));}
    setPosts((data||[]).map(p=>({...p,author:map[p.user_id]||{}})));setLoading(false);
  },[]);

  const loadViewCounts=useCallback(async()=>{
    const postIds=posts.map(p=>p.id);
    const reelIds=reels.map(r=>r.id);
    const next={};
    if(postIds.length){
      const {data,error:e}=await supabase.from("post_views").select("post_id").in("post_id",postIds);
      if(e)setError(e.message);
      (data||[]).forEach(v=>{next[`post:${v.post_id}`]=(next[`post:${v.post_id}`]||0)+1;});
    }
    if(reelIds.length){
      const {data,error:e}=await supabase.from("reel_views").select("reel_id").in("reel_id",reelIds);
      if(e && !/reel_views/i.test(e.message))setError(e.message);
      (data||[]).forEach(v=>{next[`reel:${v.reel_id}`]=(next[`reel:${v.reel_id}`]||0)+1;});
    }
    setViewCounts(next);
  },[posts,reels]);

  useEffect(()=>{loadViewCounts();},[loadViewCounts]);

  const recordPostView=async(post)=>{
    if(!user||!post?.id||post.user_id===user.id)return;
    const key=`post:${post.id}:${user.id}`;
    if(recordedViews.current.has(key))return;
    recordedViews.current.add(key);
    const {error:e}=await supabase.from("post_views").upsert(
      {post_id:post.id,user_id:user.id},{onConflict:"post_id,user_id",ignoreDuplicates:true}
    );
    if(e){recordedViews.current.delete(key);setError(e.message);}
    else setViewCounts(v=>({...v,[`post:${post.id}`]:(v[`post:${post.id}`]||0)+1}));
  };

  const recordReelView=async(reel)=>{
    if(!user||!reel?.id||reel.user_id===user.id)return;
    const key=`reel:${reel.id}:${user.id}`;
    if(recordedViews.current.has(key))return;
    recordedViews.current.add(key);
    const {error:e}=await supabase.from("reel_views").upsert(
      {reel_id:reel.id,user_id:user.id},{onConflict:"reel_id,user_id",ignoreDuplicates:true}
    );
    if(e){recordedViews.current.delete(key);setError(e.message);}
    else setViewCounts(v=>({...v,[`reel:${reel.id}`]:(v[`reel:${reel.id}`]||0)+1}));
  };

  const loadSocial=useCallback(async()=>{
    if(!user){setFriends([]);setIncoming([]);setOutgoing([]);setFollowing([]);setSavedIds([]);setNotifications([]);return;}
    const [fr,req,sent,fol,sav,noti,st,rl,gr,mem,storyViewRows]=await Promise.all([
      supabase.from("friend_requests").select("*").or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`).eq("status","accepted"),
      supabase.from("friend_requests").select("*").eq("receiver_id",user.id).eq("status","pending"),
      supabase.from("friend_requests").select("*").eq("sender_id",user.id).eq("status","pending"),
      supabase.from("follows").select("following_id").eq("follower_id",user.id),
      supabase.from("saved_posts").select("post_id").eq("user_id",user.id),
      supabase.from("notifications").select("*").eq("user_id",user.id).order("created_at",{ascending:false}).limit(50),
      supabase.from("stories").select("*").gt("expires_at",new Date().toISOString()).order("created_at",{ascending:false}),
      supabase.from("reels").select("*").order("created_at",{ascending:false}).limit(40),
      supabase.from("social_groups").select("*").order("created_at",{ascending:false}),
      supabase.from("group_members").select("group_id,role").eq("user_id",user.id),
      supabase.from("story_views").select("story_id").eq("viewer_id",user.id)
    ]);
    for(const r of [fr,req,sent,fol,sav,noti,st,rl,gr,mem,storyViewRows])if(r.error)setError(r.error.message);
    setViewedStoryIds((storyViewRows.data||[]).map(v=>v.story_id));
    const senderIds=[...new Set((req.data||[]).map(x=>x.sender_id))];let senderMap={};
    if(senderIds.length){const {data:senders,error:se}=await supabase.from("profiles").select("id,full_name,username,avatar_url,is_verified").in("id",senderIds);if(se)setError(se.message);senderMap=Object.fromEntries((senders||[]).map(p=>[p.id,p]));}
    setFriends(fr.data||[]);
    setIncoming((req.data||[]).map(x=>({...x,sender:senderMap[x.sender_id]||{}})));
    setOutgoing(sent.data||[]);
    setFollowing((fol.data||[]).map(x=>x.following_id));
    setSavedIds((sav.data||[]).map(x=>x.post_id));
    setNotifications(noti.data||[]);
    setStories(st.data||[]);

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
    setReels(reelRows.map(r=>({...r,author:reelAuthors[r.user_id]||{}})));
    setGroups(gr.data||[]);
    setGroupMembers(mem.data||[]);
  },[user?.id]);

  const loadInteractions=useCallback(async()=>{
    if(!user){setReactions({});setComments({});return;}
    const postIds=posts.map(p=>p.id);if(!postIds.length){setReactions({});setComments({});return;}
    const [r,c]=await Promise.all([
      supabase.from("post_reactions").select("post_id,user_id,reaction").in("post_id",postIds),
      supabase.from("comments").select("id,post_id,user_id,parent_id,content,created_at").in("post_id",postIds).order("created_at",{ascending:true})
    ]);
    if(r.error)setError(r.error.message);if(c.error)setError(c.error.message);
    const mine=Object.fromEntries((r.data||[]).filter(x=>x.user_id===user.id).map(x=>[x.post_id,x.reaction]));
    const byPost={};(c.data||[]).forEach(x=>(byPost[x.post_id]??=[]).push(x));setReactions(mine);setComments(byPost);
  },[user?.id,posts]);

  const loadConversations=useCallback(async()=>{
    if(!user){setConversations([]);return;}
    const {data:members,error:e}=await supabase.from("conversation_members").select("conversation_id").eq("user_id",user.id);
    if(e){setError(e.message);return;}const ids=(members||[]).map(x=>x.conversation_id);if(!ids.length){setConversations([]);return;}
    const {data:cs,error:ce}=await supabase.from("conversations").select("*").in("id",ids).order("created_at",{ascending:false});if(ce)setError(ce.message);
    const list=cs||[];const otherIds=[];
    for(const c of list){const {data:ms}=await supabase.from("conversation_members").select("user_id").eq("conversation_id",c.id);c.member_ids=(ms||[]).map(m=>m.user_id);otherIds.push(...c.member_ids.filter(id=>id!==user.id));}
    const unique=[...new Set(otherIds)];let pm={};if(unique.length){const {data:ps}=await supabase.from("profiles").select("id,full_name,avatar_url,username").in("id",unique);pm=Object.fromEntries((ps||[]).map(p=>[p.id,p]));}
    setConversations(list.map(c=>({...c,other_profile:pm[c.member_ids.find(id=>id!==user.id)]||null})));
  },[user?.id]);

  useEffect(()=>{if(!authReady)return;loadProfile();loadPosts();loadSocial();loadConversations();},[authReady,user?.id,loadProfile,loadPosts,loadSocial,loadConversations]);
  useEffect(()=>{if(posts.length)loadInteractions();},[posts,loadInteractions]);
  useEffect(()=>{
    if(!user)return;
    const channel=supabase.channel("synmeet-live-"+user.id)
      .on("postgres_changes",{event:"*",schema:"public",table:"posts"},()=>loadPosts())
      .on("postgres_changes",{event:"*",schema:"public",table:"reels"},()=>loadSocial())
      .on("postgres_changes",{event:"*",schema:"public",table:"notifications",filter:`user_id=eq.${user.id}`},()=>loadSocial())
      .on("postgres_changes",{event:"*",schema:"public",table:"messages"},()=>{if(activeConversation)loadMessages(activeConversation);})
      .subscribe();
    return()=>{supabase.removeChannel(channel);};
  },[user?.id,activeConversation,loadPosts,loadSocial]);

  const go=name=>{setPage(name);setMenuOpen(false);};
  const openAuth=mode=>{setAuthMode(mode);setAuthError("");setAuthMessage("");setAuthOpen(true);};
  const authSubmit=async e=>{e.preventDefault();setAuthBusy(true);setAuthError("");setAuthMessage("");try{
    if(authMode==="signup"){const {data,error:e2}=await supabase.auth.signUp({email:email.trim(),password,options:{data:{full_name:authName.trim()}}});if(e2)throw e2;if(data.session)setAuthOpen(false);else setAuthMessage("Account created. Check your email to confirm.");}
    else{const {error:e2}=await supabase.auth.signInWithPassword({email:email.trim(),password});if(e2)throw e2;setAuthOpen(false);}setPassword("");
  }catch(e2){setAuthError(e2.message);}finally{setAuthBusy(false);}};
  const logout=async()=>{const {error:e}=await supabase.auth.signOut();if(e)setError(e.message);else go("Home");};

  const uploadMedia=async(bucket,file)=>{if(!user||!file)throw new Error("Sign in first.");const path=`${user.id}/${Date.now()}-${crypto.randomUUID()}.${(file.name.split(".").pop()||"bin").toLowerCase()}`;const {error:e}=await supabase.storage.from(bucket).upload(path,file,{contentType:file.type,upsert:false});if(e)throw e;return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;};
  const notify=async(to,kind,message,entityId=null)=>{if(!user||!to||to===user.id)return;const {error:e}=await supabase.from("notifications").insert({user_id:to,actor_id:user.id,kind,message,entity_id:entityId});if(e)console.warn("Notification:",e.message);};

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

  const publish=async e=>{
    e.preventDefault();
    if(!user){openAuth("login");return;}
    if(!postText.trim()&&!postFiles.length)return;
    setPosting(true);setError("");
    try{
      const urls=[];
      for(const f of postFiles)urls.push(await uploadMedia("posts",f));
      const hasVideo=postFiles.some(f=>f.type.startsWith("video/"));
      const postContent=postText.trim() || (hasVideo ? "🎥 Video" : "📷 Photo");
      const payload={user_id:user.id,content:postContent,image_url:urls[0]||null,media_urls:urls,feeling:feeling||null,audience,post_type:"post",text_background:postBackground||null,text_font:postFont,media_filter:postFilter};
      const {data,error:e2}=await supabase.from("posts").insert(payload).select("id").single();
      if(e2)throw e2;
      await notifyAudience(hasVideo?"new_video":"new_post",`${displayName} ${hasVideo?"shared a video.":"shared a new post."}`,data.id,audience);
      setPostText("");setPostFiles([]);setFeeling("");setPostBackground("");setPostFont("clean");setPostFilter("none");
      await Promise.all([loadPosts(),loadSocial()]);
    }catch(e2){setError(e2.message);}finally{setPosting(false);}
  };
  const editPost=async(id,content)=>{const {error:e}=await supabase.from("posts").update({content}).eq("id",id).eq("user_id",user.id);if(e)setError(e.message);else loadPosts();};
  const deletePost=async id=>{if(!confirm("Delete this post?"))return;const {error:e}=await supabase.from("posts").delete().eq("id",id).eq("user_id",user.id);if(e)setError(e.message);else loadPosts();};
  const react=async(postId,reaction)=>{if(!user){openAuth("login");return;}const old=reactions[postId];const {error:e}=old===reaction?await supabase.from("post_reactions").delete().eq("post_id",postId).eq("user_id",user.id):await supabase.from("post_reactions").upsert({post_id:postId,user_id:user.id,reaction},{onConflict:"post_id,user_id"});if(e)setError(e.message);else loadInteractions();};
  const comment=async(postId,content,parentId=null)=>{if(!user){openAuth("login");return;}const {error:e}=await supabase.from("comments").insert({post_id:postId,user_id:user.id,content,parent_id:parentId});if(e)setError(e.message);else loadInteractions();};
  const deleteComment=async id=>{const {error:e}=await supabase.from("comments").delete().eq("id",id).eq("user_id",user.id);if(e)setError(e.message);else loadInteractions();};
  const savePost=async id=>{
    if(!user){openAuth("login");return;}
    const wasSaved=savedIds.includes(id);
    setSavedIds(current=>wasSaved?current.filter(x=>x!==id):[...current,id]);
    const result=wasSaved
      ?await supabase.from("saved_posts").delete().eq("user_id",user.id).eq("post_id",id)
      :await supabase.from("saved_posts").upsert({user_id:user.id,post_id:id},{onConflict:"user_id,post_id",ignoreDuplicates:true});
    if(result.error){
      setSavedIds(current=>wasSaved?[...current,id]:current.filter(x=>x!==id));
      setError(`Save failed: ${result.error.message}`);
    } else {
      const {data,error:refreshError}=await supabase.from("saved_posts").select("post_id").eq("user_id",user.id);
      if(refreshError)setError(`Saved, but refresh failed: ${refreshError.message}`);
      else setSavedIds((data||[]).map(row=>row.post_id));
    }
  };
  const sharePost=async post=>{const url=`${location.origin}${location.pathname}?post=${post.id}`;try{await navigator.clipboard.writeText(url);alert("Post link copied");}catch{alert(url);}};

  const openUserProfile=async id=>{
    if(!id)return;
    if(id===user?.id){go("Profile");return;}
    setViewedProfileLoading(true);
    setViewedProfile(null);setViewedProfileDetails(null);setViewedProfilePosts([]);setViewedProfileReels([]);
    go("UserProfile");

    // Load only the basic identity first. Private profile details/content are
    // not requested at all unless the viewer is an accepted friend.
    const {data:person,error:pe}=await supabase.from("profiles")
      .select("id,full_name,username,avatar_url,is_verified,is_private")
      .eq("id",id).maybeSingle();
    if(pe){setError(pe.message);setViewedProfileLoading(false);return;}
    if(!person){setError("This profile could not be found.");setViewedProfileLoading(false);return;}

    const friend=isFriend(id);
    const privateLocked=!!person.is_private&&!friend;
    setViewedProfile({...person,cover_url:null,bio:null});

    if(privateLocked){
      setViewedProfileLoading(false);
      return;
    }

    const [detailsResult,postsResult,reelsResult,extraProfileResult]=await Promise.all([
      supabase.from("profile_details").select("location,website,education,work,relationship_status").eq("user_id",id).maybeSingle(),
      supabase.from("posts").select("*").eq("user_id",id).in("audience",friend?["public","friends"]:["public"]).order("created_at",{ascending:false}).limit(50),
      supabase.from("reels").select("*").eq("user_id",id).order("created_at",{ascending:false}).limit(50),
      supabase.from("profiles").select("bio,cover_url").eq("id",id).maybeSingle()
    ]);
    if(detailsResult.error)setError(detailsResult.error.message);else setViewedProfileDetails(detailsResult.data||null);
    if(postsResult.error)setError(postsResult.error.message);else setViewedProfilePosts(postsResult.data||[]);
    if(reelsResult.error)setError(reelsResult.error.message);else setViewedProfileReels(reelsResult.data||[]);
    if(extraProfileResult.error)setError(extraProfileResult.error.message);
    else setViewedProfile(current=>current?{...current,...extraProfileResult.data}:current);
    setViewedProfileLoading(false);
  };
  const searchPeople=async()=>{if(!search.trim())return;const term=search.trim().replace(/[,%()]/g," ");const {data,error:e}=await supabase.from("profiles").select("id,full_name,username,avatar_url,is_verified,is_private").or(`full_name.ilike.%${term}%,username.ilike.%${term}%`).neq("id",user?.id||"00000000-0000-0000-0000-000000000000").limit(30);if(e)setError(e.message);else setPeople(data||[]);go("Explore");};
  const sendFriendRequest=async id=>{
    if(!user){openAuth("login");return;}
    if(!id||id===user.id||isFriend(id))return;
    setError("");
    try{
      const reverse=incoming.find(r=>r.sender_id===id);
      if(reverse){await answerRequest(reverse.id,"accepted");return;}
      const {data:existing,error:lookupError}=await supabase.from("friend_requests")
        .select("id,sender_id,receiver_id,status")
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${id}),and(sender_id.eq.${id},receiver_id.eq.${user.id})`)
        .limit(1);
      if(lookupError)throw lookupError;
      if(existing?.length){
        const row=existing[0];
        if(row.status==="accepted"){await loadSocial();return;}
        if(row.status==="pending"&&row.sender_id===user.id){await loadSocial();return;}
        if(row.status==="pending"&&row.receiver_id===user.id){
          const {data:accepted,error:acceptError}=await supabase.from("friend_requests")
            .update({status:"accepted",updated_at:new Date().toISOString()}).eq("id",row.id).select().single();
          if(acceptError)throw acceptError;
          await notify(accepted.sender_id,"friend_accepted",`${displayName} accepted your friend request.`);
          await loadSocial();return;
        }
        // Re-open a previously rejected request, preserving the one-row-per-pair rule.
        const {data:reopened,error:reopenError}=await supabase.from("friend_requests")
          .update({sender_id:user.id,receiver_id:id,status:"pending",updated_at:new Date().toISOString()})
          .eq("id",row.id).select().single();
        if(reopenError)throw reopenError;
        await notify(id,"friend_request",`${displayName} sent you a friend request.`);
        await loadSocial();return;
      }
      const {data:insert,error:insertError}=await supabase.from("friend_requests")
        .insert({sender_id:user.id,receiver_id:id,status:"pending"}).select().single();
      if(insertError)throw insertError;
      setOutgoing(rows=>[...rows.filter(r=>r.receiver_id!==id),insert]);
      await notify(id,"friend_request",`${displayName} sent you a friend request.`);
      await loadSocial();
    }catch(err){setError(`Friend request failed: ${err.message}`);}
  };
  const answerRequest=async(id,status)=>{
    const {data,error:e}=await supabase.from("friend_requests").update({status,updated_at:new Date().toISOString()}).eq("id",id).select().single();
    if(e)setError(`Could not ${status==="accepted"?"accept":"update"} friend request: ${e.message}`);
    else{if(status==="accepted")await notify(data.sender_id,"friend_accepted",`${displayName} accepted your friend request.`);await loadSocial();}
  };
  const follow=async id=>{if(!user){openAuth("login");return;}const yes=following.includes(id);const r=yes?await supabase.from("follows").delete().eq("follower_id",user.id).eq("following_id",id):await supabase.from("follows").insert({follower_id:user.id,following_id:id});if(r.error)setError(r.error.message);else loadSocial();};
  const block=async id=>{if(!user){openAuth("login");return;}const {error:e}=await supabase.from("user_blocks").insert({blocker_id:user.id,blocked_id:id});if(e)setError(e.message);else alert("Account blocked.");};

  const saveProfile=async e=>{e.preventDefault();const clean=username.trim().replace(/^@/,"").toLowerCase();if(clean&&!/^[a-z0-9_]{3,20}$/.test(clean)){setError("Username must be 3–20 letters, numbers or underscores.");return;}const {data,error:e2}=await supabase.from("profiles").upsert({id:user.id,full_name:profileName.trim(),username:clean||null,bio:bio.trim(),is_private:privacy},{onConflict:"id"}).select().single();if(e2)setError(e2.message);else{setProfile(data);setProfileEdit(false);}}
  const uploadProfile=async(kind,file)=>{if(!file||!user)return;try{const bucket=kind==="avatar"?"avatars":"covers",col=kind==="avatar"?"avatar_url":"cover_url",pathCol=kind==="avatar"?"avatar_path":"cover_path";const url=await uploadMedia(bucket,file);const path=url.split(`/${bucket}/`)[1];const {data,error:e}=await supabase.from("profiles").upsert({id:user.id,[col]:url,[pathCol]:path},{onConflict:"id"}).select().single();if(e)throw e;setProfile(data);}catch(e){setError(e.message);}};

  const reactToStory=async(story,reaction)=>{
    if(!user){openAuth("login");return;}
    const {error:e}=await supabase.from("story_reactions").upsert({story_id:story.id,user_id:user.id,reaction},{onConflict:"story_id,user_id"});
    if(e){setError(e.message);return;}
    setStoryReaction(reaction);
  };
  const startStoryEditor=(file=null)=>{
    if(!user){openAuth("login");return;}
    setStoryDraftFile(file);setStoryDraftText("");
    setStoryBackground("linear-gradient(135deg,#1877f2,#8b5cf6)");
    setStoryFilter("none");setStoryFont("clean");setStoryEditorOpen(true);
  };
  const addStory=async()=>{
    if(!user){openAuth("login");return;}
    if(!storyDraftFile&&!storyDraftText.trim()){setError("Add a photo, video, or some text to your story.");return;}
    setStorySaving(true);setError("");
    try{
      const url=storyDraftFile?await uploadMedia("stories",storyDraftFile):null;
      const payload={user_id:user.id,media_url:url,
        media_type:storyDraftFile?(storyDraftFile.type.startsWith("video/")?"video":"image"):"image",
        caption:storyDraftText.trim()||null,background:storyBackground,font_style:storyFont,
        filter_style:storyFilter,expires_at:new Date(Date.now()+24*60*60*1000).toISOString()};
      const {error:e}=await supabase.from("stories").insert(payload);
      if(e)throw e;
      setStoryEditorOpen(false);setStoryDraftFile(null);setStoryDraftText("");
      await loadSocial();
    }catch(e){setError(e.message);}finally{setStorySaving(false);}
  };
  const openReel=async reel=>{
    setSelectedReelId(reel.id);
    setReelCommentText("");
    go("Reels");
    const {data,error:e}=await supabase.from("reel_comments").select("*").eq("reel_id",reel.id).order("created_at",{ascending:true}).limit(100);
    if(e)setError(e.message);else setReelComments(data||[]);
    if(user){
      const {data:mine,error:me}=await supabase.from("reel_reactions").select("reel_id").eq("reel_id",reel.id).eq("user_id",user.id).maybeSingle();
      if(me)setError(me.message);
      setReelLikedIds(ids=>mine&&!ids.includes(reel.id)?[...ids,reel.id]:ids.filter(x=>x!==reel.id||!!mine));
    }
  };
  const toggleReelLike=async reel=>{
    if(!user){openAuth("login");return;}
    const liked=reelLikedIds.includes(reel.id);
    setReelLikedIds(ids=>liked?ids.filter(x=>x!==reel.id):[...ids,reel.id]);
    const result=liked
      ?await supabase.from("reel_reactions").delete().eq("reel_id",reel.id).eq("user_id",user.id)
      :await supabase.from("reel_reactions").upsert({reel_id:reel.id,user_id:user.id,reaction:"like"},{onConflict:"reel_id,user_id"});
    if(result.error){setReelLikedIds(ids=>liked?[...ids,reel.id]:ids.filter(x=>x!==reel.id));setError(result.error.message);}
  };
  const sendReelComment=async e=>{
    e.preventDefault();
    const reel=reels.find(r=>r.id===selectedReelId);
    if(!user){openAuth("login");return;}
    if(!reel||!reelCommentText.trim())return;
    const {data,error:e2}=await supabase.from("reel_comments").insert({reel_id:reel.id,user_id:user.id,content:reelCommentText.trim()}).select().single();
    if(e2)setError(e2.message);else{setReelComments(rows=>[...rows,data]);setReelCommentText("");}
  };
  const shareReel=async reel=>{
    const url=`${location.origin}${location.pathname}?reel=${reel.id}`;
    try{await navigator.clipboard.writeText(url);alert("Reel link copied");}catch{alert(url);}
  };

  const addReel=async file=>{
    if(!file)return;
    if(!user){openAuth("login");return;}
    if(!file.type.startsWith("video/")){setError("Please select a video file for your Reel.");return;}
    try{
      const url=await uploadMedia("reels",file);
      const {data,error:e}=await supabase.from("reels").insert({user_id:user.id,video_url:url,caption:""}).select("id").single();
      if(e)throw e;
      await notifyAudience("new_reel",`${displayName} shared a new Reel.`,data.id,"public");
      await loadSocial();
    }catch(e){setError(e.message);}
  };

  const loadMessages=async conversationId=>{if(!conversationId)return;const {data,error:e}=await supabase.from("messages").select("*").eq("conversation_id",conversationId).order("created_at",{ascending:true}).limit(200);if(e)setError(e.message);else setMessages(data||[]);};
  const startChat=async otherId=>{if(!user){openAuth("login");return;}const {data,error:e}=await supabase.rpc("synmeet_get_direct_conversation",{other_user:otherId});if(e){setError(e.message);return;}await loadConversations();setActiveConversation(data);go("Messages");loadMessages(data);};
  const sendMessage=async e=>{e.preventDefault();if(!messageText.trim()||!activeConversation)return;const {error:e2}=await supabase.from("messages").insert({conversation_id:activeConversation,sender_id:user.id,content:messageText.trim()});if(e2)setError(e2.message);else{setMessageText("");loadMessages(activeConversation);}};
  const createGroup=async e=>{e.preventDefault();if(!user){openAuth("login");return;}if(!groupName.trim())return;const {data,error:e2}=await supabase.from("social_groups").insert({owner_id:user.id,name:groupName.trim(),description:groupDescription.trim(),privacy:groupPrivacy}).select().single();if(e2){setError(e2.message);return;}const {error:me}=await supabase.from("group_members").insert({group_id:data.id,user_id:user.id,role:"owner"});if(me)setError(me.message);setGroupName("");setGroupDescription("");loadSocial();};
  const joinGroup=async id=>{const {error:e}=await supabase.from("group_members").insert({group_id:id,user_id:user.id,role:"member"});if(e)setError(e.message);else loadSocial();};
  const markRead=async id=>{const {error:e}=await supabase.from("notifications").update({is_read:true}).eq("id",id).eq("user_id",user.id);if(e)setError(e.message);else loadSocial();};

  const filteredPosts=useMemo(()=>posts.filter(p=>`${p.content||""} ${p.author?.full_name||""} ${p.author?.username||""}`.toLowerCase().includes(search.toLowerCase())),[posts,search]);
  const myFriends=useMemo(()=>friends.filter(f=>f.sender_id===user?.id||f.receiver_id===user?.id),[friends,user?.id]);
  const unread=notifications.filter(n=>!n.is_read).length;
  const isFriend=id=>myFriends.some(f=>f.sender_id===id||f.receiver_id===id);
  const userMembership=id=>groupMembers.find(m=>m.group_id===id);

  const PostCard=({post})=>{
    const [commentText,setCommentText]=useState("");const [editing,setEditing]=useState(false);
    const postArticleRef=useRef(null);
    useEffect(()=>{
      const node=postArticleRef.current;
      if(!node)return;
      const observer=new IntersectionObserver(entries=>{
        if(entries.some(entry=>entry.isIntersecting&&entry.intersectionRatio>=0.5))recordPostView(post);
      },{threshold:[0.5]});
      observer.observe(node);
      return()=>observer.disconnect();
    },[post.id]);const [editText,setEditText]=useState(post.content||"");const [showComments,setShowComments]=useState(false);const author=post.author||{};const mine=reactions[post.id];const list=comments[post.id]||[];const media=post.media_urls?.length?post.media_urls:(post.image_url?[post.image_url]:[]);
    return <article ref={postArticleRef} className="post-card"><header className="post-head"><button className="profile-link" onClick={()=>openUserProfile(post.user_id)}><Avatar src={author.avatar_url} name={author.full_name} verified={author.is_verified}/></button><button className="post-author profile-link-text" onClick={()=>openUserProfile(post.user_id)}><strong>{author.full_name||"SynMeet member"} {author.is_verified&&<VerifiedBadge/>}</strong><span>{author.username?`@${author.username} · `:""}{fmt(post.created_at)} · {post.audience||"public"}</span></button>
      {post.user_id===user?.id&&<div className="post-menu-wrap"><button className="icon-btn" onClick={()=>setEditing(v=>!v)}><MoreHorizontal/></button>{editing&&<div className="post-menu"><button onClick={()=>setEditing("edit")}><Edit3 size={15}/> Edit</button><button className="danger-text" onClick={()=>deletePost(post.id)}><Trash2 size={15}/> Delete</button></div>}</div>}</header>
      {editing==="edit"&&<div className="edit-inline"><textarea value={editText} onChange={e=>setEditText(e.target.value)}/><button className="primary" onClick={()=>{editPost(post.id,editText);setEditing(false);}}>Save</button></div>}
      {post.content&&<p className={`post-text text-font-${post.text_font||"clean"}`} style={post.text_background?{background:post.text_background,color:"#fff",padding:"24px 16px",borderRadius:12,textAlign:"center",fontSize:24,fontWeight:700,minHeight:110,display:"grid",placeItems:"center"}:undefined}>{post.content}</p>}{post.feeling&&<p className="muted small">Feeling {post.feeling}</p>}
      {media.length>0&&<div className="post-media-grid">{media.map((src,i)=>{
        const isVideo=/\.(mp4|webm|ogg|mov|m4v)(\?|$)/i.test(src);
        return isVideo
          ? <AutoPlayVideo key={src+i} src={src} style={{display:"block",width:"100%",maxHeight:600,objectFit:"contain",background:"#000",borderRadius:10,filter:post.media_filter||"none"}} />
          : <img key={src+i} src={src} alt="Post media" style={{filter:post.media_filter||"none"}}/>;
      })}</div>}
      <div className="post-stats"><span>{REACTION_ICON[mine]||"👍"} {Object.keys(reactions).includes(post.id)?"You reacted":"Reactions"} · {list.length} comments · <span className="view-count">◉ {viewCounts[`post:${post.id}`]||0} views</span></span><button onClick={()=>setShowComments(v=>!v)}>View comments</button></div>
      <div className="post-actions"><div className="reaction-wrap"><button className={mine?"active":""} onClick={()=>react(post.id,mine?"like":"like")}><Heart size={18}/> {mine?REACTION_ICON[mine]+" "+mine:"Like"}</button><select aria-label="Choose reaction" value={mine||""} onChange={e=>react(post.id,e.target.value)}><option value="">React…</option>{REACTIONS.map(r=><option key={r} value={r}>{REACTION_ICON[r]} {r}</option>)}</select></div><button onClick={()=>setShowComments(v=>!v)}><MessageCircle size={18}/> Comment</button><button onClick={()=>sharePost(post)}><Share2 size={18}/> Share</button><button className={savedIds.includes(post.id)?"active":""} onClick={()=>savePost(post.id)}><Bookmark size={18}/> Save</button></div>
      {showComments&&<div className="comments">{list.map(c=><div className="comment" key={c.id}><div className="comment-bubble"><strong>{c.user_id===user?.id?"You":"Member"}</strong><p>{c.content}</p><small>{fmt(c.created_at)}</small></div>{c.user_id===user?.id&&<button className="tiny-icon" onClick={()=>deleteComment(c.id)}><Trash2 size={14}/></button>}</div>)}<form className="comment-form" onSubmit={e=>{e.preventDefault();if(commentText.trim()){comment(post.id,commentText.trim());setCommentText("");}}}><input value={commentText} onChange={e=>setCommentText(e.target.value)} placeholder="Write a comment…"/><button className="send-btn"><Send size={16}/></button></form></div>}
    </article>;
  };

  const renderFeed=()=> <><div className="stories-strip"><button className="story-create" onClick={()=>startStoryEditor()}><Plus/>Create story</button>{stories.slice(0,8).map((s,i)=><button className={`story-chip ${viewedStoryIds.includes(s.id)?"story-viewed":"story-unviewed"}`} key={s.id} onClick={()=>openStory(i)}>{s.media_url?<img src={s.media_url} alt="" style={{filter:s.filter_style||"none"}} onError={e=>retryStoryImage(s,e)}/>:<span className="story-text-thumb" style={{background:s.background||"linear-gradient(135deg,#1877f2,#8b5cf6)"}}>{s.caption||"Text story"}</span>}<span>{s.user_id===user?.id?"Your story":"Story"}</span></button>)}</div>
    <form className="composer" onSubmit={publish}><div className="composer-row"><Avatar src={profile?.avatar_url} name={displayName} verified={profile?.is_verified}/><textarea value={postText} onChange={e=>setPostText(e.target.value)} placeholder={user?`What's on your mind, ${displayName.split(" ")[0]}?`:"Sign in to share a post"}/></div>
      <div className="creator-tools">
        <label>Text background<select value={postBackground} onChange={e=>setPostBackground(e.target.value)}>
          <option value="">None</option><option value="linear-gradient(135deg,#1877f2,#8b5cf6)">Blue / Purple</option>
          <option value="linear-gradient(135deg,#ff416c,#ff4b2b)">Pink / Red</option><option value="linear-gradient(135deg,#11998e,#38ef7d)">Green</option>
          <option value="linear-gradient(135deg,#232526,#414345)">Dark</option><option value="linear-gradient(135deg,#f7971e,#ffd200)">Orange / Yellow</option>
        </select></label>
        <label>Font<select value={postFont} onChange={e=>setPostFont(e.target.value)}><option value="clean">Clean</option><option value="serif">Serif</option><option value="bold">Bold</option><option value="rounded">Rounded</option></select></label>
        <label>Photo / video filter<select value={postFilter} onChange={e=>setPostFilter(e.target.value)}><option value="none">Original</option><option value="grayscale(1)">B&W</option><option value="sepia(.65)">Vintage</option><option value="saturate(1.6)">Vivid</option><option value="contrast(1.2) brightness(1.05)">Bright</option></select></label>
      </div>
      {postFiles.length>0&&<div className="selected-files">{postFiles.map((f,i)=><span key={i}>{f.name}</span>)}</div>}
      <div className="composer-bottom"><label className="upload-label"><ImageIcon size={19}/> Photo/video<input ref={postInput} hidden type="file" accept="image/*,video/mp4,video/webm,video/quicktime" multiple onChange={e=>setPostFiles(Array.from(e.target.files||[]).slice(0,10))}/></label><select value={audience} onChange={e=>setAudience(e.target.value)}><option value="public">🌐 Public</option><option value="friends">👥 Friends</option><option value="private">🔒 Only me</option></select><input className="feeling-input" value={feeling} onChange={e=>setFeeling(e.target.value)} placeholder="Feeling / activity"/><button className="primary" disabled={posting||(!postText.trim()&&!postFiles.length)}>{posting?"Publishing…":"Publish"}</button></div></form>
    <div className="posts-list">
      {loading?<div className="loading">Loading feed…</div>:(()=>{
        const timeline=[
          ...filteredPosts.filter(p=>p.post_type!=="reel").map(p=>({...p,feedKind:"post"})),
          ...reels.map(r=>({...r,feedKind:"reel"}))
        ].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
        return timeline.map(item=>item.feedKind==="reel"?
          <article className="post-card reel-feed-card" key={`reel-${item.id}`} ref={node=>{
            if(!node)return;
            const key=`reel-observer-${item.id}`;
            if(node.dataset.viewObserver===key)return;
            node.dataset.viewObserver=key;
            const observer=new IntersectionObserver(entries=>{
              if(entries.some(entry=>entry.isIntersecting&&entry.intersectionRatio>=0.5))recordReelView(item);
            },{threshold:[0.5]});
            observer.observe(node);
          }}>
            <header className="post-head">
              <button className="profile-link" onClick={()=>openUserProfile(item.user_id)}><Avatar src={item.author?.avatar_url} name={item.author?.full_name} verified={item.author?.is_verified}/></button>
              <button className="post-author profile-link-text" onClick={()=>openUserProfile(item.user_id)}><strong>{item.author?.full_name||"SynMeet member"} {item.author?.is_verified&&<VerifiedBadge/>}</strong><span>{item.author?.username?`@${item.author.username} · `:""}{fmt(item.created_at)} · Reel</span></button>
            </header>
            {item.caption&&<p className="post-text">{item.caption}</p>}
            <button type="button" className="reel-feed-preview" onClick={()=>openReel(item)} aria-label="Open this Reel">
              <video src={item.video_url} preload="metadata" muted playsInline/>
              <span className="reel-preview-play"><Play fill="currentColor"/></span>
              <span className="reel-preview-hint">Open Reel</span>
            </button>
            <div className="post-stats"><span className="view-count">◉ {viewCounts[`reel:${item.id}`]||0} views</span></div>
          </article>
          :<PostCard key={`post-${item.id}`} post={item}/>);
      })()}
      {!loading&&!filteredPosts.length&&!reels.length&&<div className="empty-state"><Users/><h3>Your feed is ready</h3><p>Follow people or add friends to see their updates.</p></div>}
    </div></>;

  if(showSplash){
    return <div className="synmeet-splash" aria-label="SynMeet loading">
      <img src={synmeetLogo} alt="SynMeet"/>
    </div>;
  }

  return <div className={`app-shell ${dark?"dark":""}`}>

    <style>{`
      @keyframes synmeet-story-spin { to { transform: rotate(360deg); } }

      .creator-tools{display:flex;gap:10px;flex-wrap:wrap;padding:10px 0;align-items:center}
      .creator-tools label{display:flex;gap:6px;align-items:center;font-size:12px;color:var(--muted,#65676b)}
      .creator-tools select{max-width:150px;padding:7px;border:1px solid var(--border,#ddd);border-radius:8px;background:var(--surface,#fff);color:inherit}
      .story-editor-modal{width:min(560px,94vw);max-height:92vh;overflow:auto;background:var(--surface,#fff);color:var(--text,#1c1e21);border-radius:16px;padding:18px;display:flex;flex-direction:column;gap:12px}
      .story-editor-modal header{display:flex;align-items:center;justify-content:space-between}
      .story-editor-modal h2{margin:0;font-size:20px}
      .story-editor-preview{position:relative;width:100%;aspect-ratio:9/14;max-height:420px;border-radius:14px;overflow:hidden;display:grid;place-items:center;color:white;text-align:center;padding:22px}
      .story-editor-preview img,.story-editor-preview video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
      .story-editor-text{position:relative;z-index:1;color:white;font-size:28px;font-weight:700;text-shadow:0 2px 8px #0008;white-space:pre-wrap;overflow-wrap:anywhere}
      .story-editor-modal textarea{width:100%;min-height:76px;padding:12px;border:1px solid var(--border,#ddd);border-radius:10px;background:var(--surface,#fff);color:inherit;resize:vertical}
      .story-editor-actions{display:flex;justify-content:space-between;gap:10px}
      .story-tools{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
      .story-tools label{display:flex;flex-direction:column;align-items:stretch}
      .story-tools select{max-width:none}
      .story-text-only{width:100%;height:100%;display:grid;place-items:center;color:#fff;font-size:30px;font-weight:700;text-align:center;padding:30px;white-space:pre-wrap}
      .story-caption-overlay{position:absolute;z-index:2;left:8%;right:8%;bottom:16%;padding:12px;color:#fff;text-align:center;font-size:25px;font-weight:700;text-shadow:0 2px 8px #000}
      .story-font-serif,.text-font-serif{font-family:Georgia,serif}
      .story-font-bold,.text-font-bold{font-weight:900;letter-spacing:.02em}
      .story-font-rounded,.text-font-rounded{font-family:ui-rounded,"Arial Rounded MT Bold",system-ui,sans-serif}
      .story-text-thumb{width:100%;height:100%;display:grid;place-items:center;color:white;font-weight:800;font-size:14px;padding:6px;text-align:center;overflow:hidden}
      @media(max-width:600px){.story-tools{grid-template-columns:1fr}.story-editor-actions{flex-direction:column}.creator-tools label{font-size:11px}}


      .reel-feed-preview{position:relative;display:block;width:100%;padding:0;border:0;border-radius:12px;overflow:hidden;background:#080808;cursor:pointer}
      .reel-feed-preview video{display:block;width:100%;max-height:520px;aspect-ratio:9/12;object-fit:contain;background:#080808}
      .reel-preview-play{position:absolute;inset:0;display:grid;place-items:center;color:white;filter:drop-shadow(0 2px 8px #000)}
      .reel-preview-play svg{width:56px;height:56px}
      .reel-preview-hint{position:absolute;bottom:12px;left:12px;color:#fff;background:#0009;padding:5px 9px;border-radius:20px;font-size:12px}
      .reel-viewer-layout{display:grid;grid-template-columns:minmax(0,1fr) 68px minmax(220px,280px);gap:12px;align-items:stretch;max-width:1050px;margin:0 auto}
      .reel-viewer-stage{position:relative;background:#050505;border-radius:14px;min-height:70vh;display:grid;place-items:center;overflow:hidden}
      .reel-full-video{width:100%;height:78vh;max-height:850px;object-fit:contain;background:#050505}
      .reel-viewer-caption{position:absolute;bottom:12px;left:14px;right:14px;color:#fff;text-shadow:0 1px 5px #000}
      .reel-side-actions{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px}
      .reel-side-actions button{display:flex;flex-direction:column;align-items:center;gap:5px;border:0;background:transparent;color:inherit;cursor:pointer;font-size:12px}
      .reel-side-actions button svg{width:28px;height:28px}
      .reel-side-actions button.liked{color:#e1306c}
      .reel-comments-panel{background:var(--surface,#fff);border-radius:12px;padding:12px;display:flex;flex-direction:column;min-height:250px;max-height:78vh}
      .reel-comments-panel h3{margin:0 0 10px}
      .reel-comments-list{overflow:auto;flex:1}
      .reel-comments-list p{font-size:13px;border-bottom:1px solid var(--border,#eee);padding:7px 0}
      .reel-comments-panel form{display:flex;gap:6px}
      .reel-comments-panel input{min-width:0;flex:1;border:1px solid var(--border,#ddd);border-radius:20px;padding:9px}
      .reel-grid-tile{position:relative;border:0;padding:0;background:#050505;border-radius:10px;overflow:hidden;cursor:pointer}
      .reel-grid-tile video{width:100%;aspect-ratio:9/14;object-fit:cover;display:block}
      .reel-grid-tile>span{position:absolute;inset:0;display:grid;place-items:center;color:white}
      .reel-grid-tile svg{width:34px;height:34px;filter:drop-shadow(0 2px 4px #000)}
      @media(max-width:850px){.reel-viewer-layout{grid-template-columns:minmax(0,1fr) 54px}.reel-comments-panel{grid-column:1/-1;max-height:260px}.reel-full-video{height:72vh}}
      @media(max-width:560px){.reel-viewer-layout{grid-template-columns:minmax(0,1fr) 48px;gap:6px}.reel-viewer-stage{min-height:60vh}.reel-full-video{height:68vh}.reel-side-actions{gap:16px}}
\n      @keyframes synmeet-fade-up { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
      @property --story-angle { syntax: "<angle>"; initial-value: 0deg; inherits: false; }
      .story-chip { position:relative; isolation:isolate; border:3px solid transparent; }
      .story-chip.story-unviewed {
        background:
          linear-gradient(var(--surface,#fff),var(--surface,#fff)) padding-box,
          conic-gradient(from var(--story-angle),#ff3b8d,#ff9f0a,#ffe44d,#25d366,#00c7ff,#6c4dff,#ff3b8d) border-box;
        animation: synmeet-story-border 3.2s linear infinite;
      }
      .story-chip.story-viewed { border:3px solid transparent; background:var(--surface,#fff); }
      .story-chip img { display:block; position:relative; z-index:1; width:100%; height:100%; object-fit:cover; border-radius:12px; }
      .story-chip .story-text-thumb { position:relative; z-index:1; }
      .story-chip > span:last-child { position:relative; z-index:2; }
      @keyframes synmeet-story-border { to { --story-angle:360deg; } }
      .post-card, .section-card, .composer { animation:synmeet-fade-up .32s ease both; }
      .view-count { color:var(--muted,#65676b); font-size:12px; white-space:nowrap; }
      .profile-link,.profile-link-text{border:0;background:transparent;color:inherit;padding:0;cursor:pointer;text-align:left}
      .profile-link{display:inline-flex;flex:0 0 auto}
      .profile-link-text{display:flex;flex-direction:column;gap:3px;min-width:0}
      .profile-actions{display:flex;gap:8px;flex-wrap:wrap;margin-left:auto}
      .profile-card .profile-summary{gap:16px}
      .profile-details p{overflow-wrap:anywhere}
      .private-account-notice{display:flex;flex-direction:column;align-items:center;text-align:center;padding:34px 20px}
      .private-account-notice h2{display:flex;align-items:center;gap:9px;margin:0 0 8px;font-size:20px}
      .private-account-notice p{margin:0;color:var(--muted,#65676b)}

      @media (prefers-reduced-motion:reduce) {
        .story-chip.story-unviewed::before,.post-card,.section-card,.composer { animation:none!important; }
      }
    `}</style>

    <header className="topbar"><div className="topbar-left"><button className="mobile-menu icon-btn" onClick={()=>setMenuOpen(v=>!v)}><Menu/></button><button className="brand" onClick={()=>go("Home")} aria-label="SynMeet home"><img className="brand-logo" src={synmeetMark} alt="" onError={e=>{e.currentTarget.style.display="none";e.currentTarget.parentElement?.classList.add("brand-logo-failed");}}/><span className="brand-word">SynMeet</span></button><div className="search-box"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==="Enter"&&searchPeople()} placeholder="Search SynMeet"/><button onClick={searchPeople}><Search size={15}/></button></div></div>
      <nav className="top-tabs">{[["Home",Home],["Friends",Users],["Reels",Play],["Messages",MessageCircle]].map(([n,I])=><button key={n} className={page===n?"selected":""} onClick={()=>go(n)} title={n}><I/></button>)}</nav>
      <div className="top-actions"><button className="icon-btn" onClick={()=>setDark(v=>!v)} title="Theme">{dark?<Sun/>:<Moon/>}</button><button className="icon-btn notification-btn" onClick={()=>go("Notifications")}><Bell/>{unread>0&&<i>{unread}</i>}</button><button className="profile-top" onClick={()=>user?go("Profile"):openAuth("login")}><Avatar size={34} src={profile?.avatar_url} name={displayName} verified={profile?.is_verified}/></button>{user?<button className="login-button" onClick={logout}><LogOut size={16}/> Logout</button>:<button className="login-button" onClick={()=>openAuth("login")}>Sign in</button>}</div>
    </header>
    <div className="app-layout"><aside className={`left-sidebar ${menuOpen?"open":""}`}><button className="sidebar-user" onClick={()=>user?go("Profile"):openAuth("login")}><Avatar src={profile?.avatar_url} name={displayName}/><span><b>{user?displayName:"Sign in to SynMeet"}</b><small>View your profile</small></span></button><div className="side-label">MENU</div>{NAV.map(([n,I])=><button key={n} className={`nav-item ${page===n?"active":""}`} onClick={()=>go(n)}><I/><span>{n}</span>{n==="Notifications"&&unread>0&&<em>{unread}</em>}</button>)}<div className="sidebar-foot">SynMeet · Make connections meaningful.</div></aside>
    <main className="main-content">{error&&<div className="error-banner">{error}<button onClick={()=>setError("")}><X size={16}/></button></div>}
      {page==="Home"&&renderFeed()}
      {page==="Profile"&&<><div className="page-heading"><h1>My Profile</h1></div><section className="profile-card"><div className="cover-photo" style={{backgroundImage:profile?.cover_url?`url(${profile.cover_url})`:undefined}}><button className="cover-change" onClick={()=>coverInput.current?.click()}><Camera size={16}/> Change cover</button><input ref={coverInput} hidden type="file" accept="image/*" onChange={e=>uploadProfile("cover",e.target.files?.[0])}/></div><div className="profile-summary"><div className="profile-avatar-wrap"><Avatar size={104} src={profile?.avatar_url} name={displayName} verified={profile?.is_verified}/><button onClick={()=>avatarInput.current?.click()}><Camera size={16}/></button><input ref={avatarInput} hidden type="file" accept="image/*" onChange={e=>uploadProfile("avatar",e.target.files?.[0])}/></div><div className="profile-details"><h2>{displayName} {profile?.is_verified&&<><VerifiedBadge/> <span>Verified</span></>}</h2><p>{profile?.username?`@${profile.username}`:"Username not set"}</p><p>{profile?.bio||"Add a bio to your profile."}</p></div><button className="secondary edit-profile" onClick={()=>setProfileEdit(v=>!v)}><Edit3 size={16}/> Edit profile</button></div></section>
        {profileEdit&&<form className="edit-profile-form" onSubmit={saveProfile}><label>Full name<input value={profileName} onChange={e=>setProfileName(e.target.value)} required/></label><label>Username<input value={username} onChange={e=>setUsername(e.target.value)}/></label><label>Bio<textarea value={bio} onChange={e=>setBio(e.target.value)}/></label><label className="inline-check"><input type="checkbox" checked={privacy} onChange={e=>setPrivacy(e.target.checked)}/> Private profile</label><button className="primary"><Save size={16}/> Save profile</button></form>}
        <div className="profile-tabs"><button className="active">Posts</button><button onClick={()=>go("Friends")}>Friends ({myFriends.length})</button><button onClick={()=>go("Saved")}>Saved</button></div><div className="posts-list">{posts.filter(p=>p.user_id===user?.id).map(p=><PostCard key={p.id} post={p}/>)}</div></>}
      {page==="UserProfile"&&<>
        <div className="page-heading"><button className="secondary" onClick={()=>go("Explore")}>← Back</button><h1>Profile</h1></div>
        {viewedProfileLoading?<div className="loading">Loading profile…</div>:viewedProfile&&<>
          <section className="profile-card">
            {!viewedProfile.is_private||isFriend(viewedProfile.id)?<div className="cover-photo" style={{backgroundImage:viewedProfile.cover_url?`url(${viewedProfile.cover_url})`:undefined}}></div>:null}
            <div className="profile-summary"><Avatar size={104} src={viewedProfile.avatar_url} name={viewedProfile.full_name} verified={viewedProfile.is_verified}/>
              <div className="profile-details"><h2>{viewedProfile.full_name||"SynMeet member"} {viewedProfile.is_verified&&<VerifiedBadge/>}</h2><p>{viewedProfile.username?`@${viewedProfile.username}`:""}</p>
                {(!viewedProfile.is_private||isFriend(viewedProfile.id))&&<p>{viewedProfile.bio||"No bio added."}</p>}
              </div>
              <div className="profile-actions"><button className="primary" disabled={isFriend(viewedProfile.id)||outgoing.some(r=>r.receiver_id===viewedProfile.id)} onClick={()=>sendFriendRequest(viewedProfile.id)}>{isFriend(viewedProfile.id)?"Friends":outgoing.some(r=>r.receiver_id===viewedProfile.id)?"Request sent":incoming.some(r=>r.sender_id===viewedProfile.id)?"Accept request":"Add friend"}</button><button className="secondary" onClick={()=>startChat(viewedProfile.id)}>Message</button></div>
            </div>
          </section>
          {viewedProfile.is_private&&!isFriend(viewedProfile.id)?<section className="section-card private-account-notice"><h2><Lock size={20}/> This account is private</h2><p>Add this person as a friend to see their posts, Reels and profile details.</p></section>:<>
            {viewedProfileDetails&&<section className="section-card"><h3>About</h3>{viewedProfileDetails.location&&<p><b>Location:</b> {viewedProfileDetails.location}</p>}{viewedProfileDetails.education&&<p><b>Education:</b> {viewedProfileDetails.education}</p>}{viewedProfileDetails.work&&<p><b>Work:</b> {viewedProfileDetails.work}</p>}{viewedProfileDetails.website&&<p><b>Website:</b> <a href={viewedProfileDetails.website} target="_blank" rel="noreferrer">{viewedProfileDetails.website}</a></p>}{viewedProfileDetails.relationship_status&&<p><b>Relationship:</b> {viewedProfileDetails.relationship_status}</p>}</section>}
            <div className="page-heading"><h2>Posts</h2></div><div className="posts-list">{viewedProfilePosts.map(post=><PostCard key={post.id} post={{...post,author:viewedProfile}}/>)}{!viewedProfilePosts.length&&<div className="empty-state">No posts to show.</div>}</div>
            <div className="page-heading"><h2>Reels</h2></div><div className="reels-grid">{viewedProfileReels.map(reel=><button className="reel-grid-tile" key={reel.id} onClick={()=>openReel(reel)}><video src={reel.video_url} muted preload="metadata" playsInline/><span><Play fill="currentColor"/></span></button>)}{!viewedProfileReels.length&&<div className="empty-state">No Reels to show.</div>}</div>
          </>}
        </>}
      </>}
      {page==="Friends"&&<><div className="page-heading"><h1>Friends</h1><p>Find people and manage requests.</p></div><div className="section-card"><h3>Friend requests</h3>{incoming.length?incoming.map(r=><div className="person-row" key={r.id}><button className="profile-link" onClick={()=>openUserProfile(r.sender_id)}><Avatar name={r.sender?.full_name} src={r.sender?.avatar_url}/></button><button className="person-info profile-link-text" onClick={()=>openUserProfile(r.sender_id)}><b>{r.sender?.full_name||"SynMeet member"}</b><small>@{r.sender?.username||"member"}</small></button><button className="primary" onClick={()=>answerRequest(r.id,"accepted")}>Accept</button><button className="secondary" onClick={()=>answerRequest(r.id,"rejected")}>Reject</button></div>):<p className="muted">No pending requests.</p>}</div><div className="section-card"><h3>People you may know</h3>{people.map(p=><div className="person-row" key={p.id}><button className="profile-link" onClick={()=>openUserProfile(p.id)}><Avatar src={p.avatar_url} name={p.full_name} verified={p.is_verified}/></button><button className="person-info profile-link-text" onClick={()=>openUserProfile(p.id)}><b>{p.full_name} {p.is_verified&&<VerifiedBadge/>}</b><small>@{p.username||"member"}</small></button><button className="primary" disabled={isFriend(p.id)||outgoing.some(r=>r.receiver_id===p.id)} onClick={()=>sendFriendRequest(p.id)}><UserPlus size={15}/> {isFriend(p.id)?"Friends":outgoing.some(r=>r.receiver_id===p.id)?"Request sent":"Add friend"}</button><button className="secondary" onClick={()=>follow(p.id)}>{following.includes(p.id)?"Following":"Follow"}</button><button className="secondary" onClick={()=>startChat(p.id)}>Message</button></div>)}{!people.length&&<p className="muted">Use search above to find people.</p>}</div><div className="section-card"><h3>Your friends</h3>{myFriends.map(f=>{const otherId=f.sender_id===user?.id?f.receiver_id:f.sender_id;return <div className="person-row" key={f.id}><button className="secondary" onClick={()=>openUserProfile(otherId)}>View friend profile</button><span className="muted">{fmt(f.created_at)}</span></div>;})}{!myFriends.length&&<p className="muted">Your accepted friends will appear here.</p>}</div></>}
      {page==="Explore"&&<><div className="page-heading"><h1>Search & Explore</h1></div><div className="section-card"><h3>People</h3>{people.map(p=><div className="person-row" key={p.id}><button className="profile-link" onClick={()=>openUserProfile(p.id)}><Avatar src={p.avatar_url} name={p.full_name} verified={p.is_verified}/></button><button className="person-info profile-link-text" onClick={()=>openUserProfile(p.id)}><b>{p.full_name} {p.is_verified&&<VerifiedBadge/>}</b><small>@{p.username||"member"}</small></button><button className="primary" disabled={isFriend(p.id)||outgoing.some(r=>r.receiver_id===p.id)} onClick={()=>sendFriendRequest(p.id)}>{isFriend(p.id)?"Friends":outgoing.some(r=>r.receiver_id===p.id)?"Request sent":"Add friend"}</button><button className="secondary" onClick={()=>startChat(p.id)}>Message</button><button className="secondary" onClick={()=>block(p.id)}>Block</button></div>)}</div><div className="posts-list">{filteredPosts.map(p=><PostCard key={p.id} post={p}/>)}</div></>}
      {page==="Saved"&&<><div className="page-heading"><h1>Saved posts</h1></div><div className="posts-list">{posts.filter(p=>savedIds.includes(p.id)).map(p=><PostCard key={p.id} post={p}/>)}</div>{!savedIds.length&&<div className="empty-state"><Bookmark/><h3>No saved posts yet</h3></div>}</>}
      {page==="Notifications"&&<><div className="page-heading"><h1>Notifications</h1></div><div className="notification-list">{notifications.map(n=><button className={`notification-item ${!n.is_read?"unread":""}`} key={n.id} onClick={()=>markRead(n.id)}><span className="notification-symbol"><Bell/></span><span><strong>{n.message}</strong><small>{fmt(n.created_at)}</small></span>{!n.is_read&&<i>New</i>}</button>)}</div>{!notifications.length&&<div className="empty-state">No notifications yet.</div>}</>}
      {page==="Messages"&&<><div className="page-heading"><h1>Messenger</h1></div><div className="messenger-layout"><aside className="conversation-list">{conversations.map(c=><button className={activeConversation===c.id?"selected":""} key={c.id} onClick={()=>{setActiveConversation(c.id);loadMessages(c.id);}}><Avatar name={c.title||c.other_profile?.full_name} src={c.other_profile?.avatar_url}/><span>{c.title||c.other_profile?.full_name||"Conversation"}</span></button>)}{!conversations.length&&<p className="muted">Start a chat from a person's profile or search results.</p>}</aside><section className="chat-panel">{activeConversation?<><div className="chat-messages">{messages.map(m=><div key={m.id} className={`chat-bubble ${m.sender_id===user?.id?"mine":""}`}>{m.deleted_at?"Message deleted":m.content}<small>{fmt(m.created_at)}</small></div>)}</div><form className="chat-compose" onSubmit={sendMessage}><input value={messageText} onChange={e=>setMessageText(e.target.value)} placeholder="Write a message…"/><button className="primary"><Send size={17}/></button></form></>:<div className="empty-state"><MessageCircle/><h3>Select a conversation</h3><p>Find a person in Search to start chatting.</p></div>}</section></div></>}
      {page==="Groups"&&<><div className="page-heading"><h1>Groups</h1></div><form className="section-card create-group" onSubmit={createGroup}><h3>Create a group</h3><input value={groupName} onChange={e=>setGroupName(e.target.value)} placeholder="Group name" required/><textarea value={groupDescription} onChange={e=>setGroupDescription(e.target.value)} placeholder="Description"/><select value={groupPrivacy} onChange={e=>setGroupPrivacy(e.target.value)}><option value="public">Public</option><option value="private">Private</option></select><button className="primary">Create group</button></form><div className="section-card"><h3>Discover groups</h3>{groups.map(g=><div className="person-row" key={g.id}><div className="person-info"><b>{g.name}</b><small>{g.description} · {g.privacy}</small></div>{userMembership(g.id)?<span className="muted">Joined · {userMembership(g.id).role}</span>:<button className="primary" onClick={()=>joinGroup(g.id)}>Join group</button>}</div>)}</div></>}
      {page==="Reels"&&<><div className="page-heading"><button className="secondary" onClick={()=>setSelectedReelId(null)}>All Reels</button><h1>Reels</h1><button className="primary" onClick={()=>user?reelInput.current?.click():openAuth("login")}><Plus/> Create reel</button><input ref={reelInput} hidden type="file" accept="video/mp4,video/webm" onChange={e=>addReel(e.target.files?.[0])}/></div>
        {selectedReelId&&reels.some(r=>r.id===selectedReelId)?(()=>{
          const r=reels.find(x=>x.id===selectedReelId);
          return <div className="reel-viewer-layout">
            <div className="reel-viewer-stage">
              <video key={r.id} src={r.video_url} autoPlay playsInline controls loop className="reel-full-video"/>
              <div className="reel-viewer-caption">{r.caption||""}</div>
            </div>
            <aside className="reel-side-actions">
              <button className={reelLikedIds.includes(r.id)?"liked":""} onClick={()=>toggleReelLike(r)}><Heart fill={reelLikedIds.includes(r.id)?"currentColor":"none"}/><span>Like</span></button>
              <button onClick={()=>document.getElementById("reel-comment-input")?.focus()}><MessageCircle/><span>Comment</span></button>
              <button onClick={()=>shareReel(r)}><Share2/><span>Share</span></button>
              <span className="view-count">◉ {viewCounts[`reel:${r.id}`]||0}</span>
            </aside>
            <section className="reel-comments-panel">
              <h3>Comments</h3><div className="reel-comments-list">{reelComments.map(c=><p key={c.id}><strong>{c.user_id===user?.id?"You":"Member"}</strong> {c.content}</p>)}</div>
              <form onSubmit={sendReelComment}><input id="reel-comment-input" value={reelCommentText} onChange={e=>setReelCommentText(e.target.value)} placeholder="Write a comment…"/><button className="primary"><Send size={16}/></button></form>
            </section>
          </div>;
        })():<div className="reels-grid">{reels.map(r=><button className="reel-grid-tile" key={r.id} onClick={()=>openReel(r)}><video src={r.video_url} muted preload="metadata" playsInline/><span><Play fill="currentColor"/></span></button>)}{!reels.length&&<div className="empty-state">No reels yet. Create the first one.</div>}</div>}
      </>}
      {page==="Memories"&&<><div className="page-heading"><h1>Memories</h1></div><div className="empty-state"><Clock/><h3>On This Day</h3><p>Memories will appear here when older posts exist.</p></div></>}
      {page==="Settings"&&<><div className="page-heading"><h1>Settings & Privacy</h1></div><div className="section-card"><h3>Account</h3><p>{user?.email}</p><button className="secondary" onClick={async()=>{const {error:e}=await supabase.auth.resetPasswordForEmail(user.email);if(e)setError(e.message);else alert("Password reset email sent.");}}>Send password reset email</button><label className="inline-check"><input type="checkbox" checked={privacy} onChange={async e=>{setPrivacy(e.target.checked);const {error:er}=await supabase.from("profiles").update({is_private:e.target.checked}).eq("id",user.id);if(er)setError(er.message);}}/> Private profile</label><button className="secondary" onClick={()=>setDark(v=>!v)}>{dark?<Sun/>:<Moon/>} Toggle dark mode</button></div><div className="section-card"><h3>Blocked accounts</h3><p className="muted">Block or unblock people from their search result cards.</p></div></>}
    </main></div>
    <input ref={storyInput} hidden type="file" accept="image/*,video/mp4,video/webm,video/quicktime" onChange={e=>setStoryDraftFile(e.target.files?.[0]||null)}/>
    {storyEditorOpen&&<div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&!storySaving&&setStoryEditorOpen(false)}>
      <section className="story-editor-modal">
        <header><h2>Create story</h2><button className="icon-btn" onClick={()=>setStoryEditorOpen(false)} disabled={storySaving}><X/></button></header>
        <div className="story-editor-preview" style={{background:storyBackground}}>
          {storyDraftFile&&storyDraftFile.type.startsWith("video/")?<video src={storyPreviewUrl} controls playsInline style={{filter:storyFilter}}/>:
            storyDraftFile?<img src={storyPreviewUrl} alt="Story preview" style={{filter:storyFilter}}/>:null}
          {storyDraftText&&<div className={`story-editor-text story-font-${storyFont}`}>{storyDraftText}</div>}
          {!storyDraftFile&&!storyDraftText&&<span>Write something or add a photo / video</span>}
        </div>
        <textarea value={storyDraftText} onChange={e=>setStoryDraftText(e.target.value)} placeholder="Add text to your story…" maxLength={500}/>
        <div className="creator-tools story-tools">
          <label>Background<select value={storyBackground} onChange={e=>setStoryBackground(e.target.value)}>
            <option value="linear-gradient(135deg,#1877f2,#8b5cf6)">Blue / Purple</option><option value="linear-gradient(135deg,#ff416c,#ff4b2b)">Pink / Red</option><option value="linear-gradient(135deg,#11998e,#38ef7d)">Green</option><option value="linear-gradient(135deg,#232526,#414345)">Dark</option><option value="linear-gradient(135deg,#f7971e,#ffd200)">Orange / Yellow</option><option value="linear-gradient(135deg,#ee0979,#ff6a00)">Sunset</option>
          </select></label>
          <label>Font<select value={storyFont} onChange={e=>setStoryFont(e.target.value)}><option value="clean">Clean</option><option value="serif">Serif</option><option value="bold">Bold</option><option value="rounded">Rounded</option></select></label>
          <label>Filter<select value={storyFilter} onChange={e=>setStoryFilter(e.target.value)}><option value="none">Original</option><option value="grayscale(1)">B&W</option><option value="sepia(.65)">Vintage</option><option value="saturate(1.6)">Vivid</option><option value="contrast(1.2) brightness(1.05)">Bright</option></select></label>
        </div>
        <div className="story-editor-actions">
          <button className="secondary" onClick={()=>storyInput.current?.click()}>Choose photo / video</button>
          <button className="primary" onClick={addStory} disabled={storySaving||(!storyDraftFile&&!storyDraftText.trim())}>{storySaving?"Publishing…":"Share to story"}</button>
        </div>
      </section>
    </div>}
    {activeStoryIndex!==null&&stories[activeStoryIndex]&&<div className="story-viewer" role="dialog" aria-modal="true" onClick={()=>setActiveStoryIndex(null)}>
      <div className="story-viewer-card" onClick={e=>e.stopPropagation()}>
        <div className="story-progress-track"><span key={stories[activeStoryIndex].id} className="story-progress-fill"/></div>
        <div className="story-viewer-head"><strong>{stories[activeStoryIndex].user_id===user?.id?"Your story":"SynMeet story"}</strong><button onClick={()=>setActiveStoryIndex(null)} aria-label="Close story"><X/></button></div>
        <div className="story-viewer-media">
          {stories[activeStoryIndex].media_url?(stories[activeStoryIndex].media_type==="video"?<video src={stories[activeStoryIndex].media_url} autoPlay playsInline controls style={{filter:stories[activeStoryIndex].filter_style||"none"}} onError={e=>{e.currentTarget.style.display="none";}}/>:<img src={stories[activeStoryIndex].media_url} alt="Story" style={{filter:stories[activeStoryIndex].filter_style||"none"}} onError={e=>retryStoryImage(stories[activeStoryIndex],e)}/>):null}
          {!stories[activeStoryIndex].media_url&&<div className="story-text-only" style={{background:stories[activeStoryIndex].background||"linear-gradient(135deg,#1877f2,#8b5cf6)"}}>{stories[activeStoryIndex].caption}</div>}
          {stories[activeStoryIndex].media_url&&stories[activeStoryIndex].caption&&<div className={`story-caption-overlay story-font-${stories[activeStoryIndex].font_style||"clean"}`}>{stories[activeStoryIndex].caption}</div>}
          <button className="story-hit story-hit-left" aria-label="Previous story" onClick={()=>moveStory(-1)}/><button className="story-hit story-hit-right" aria-label="Next story" onClick={()=>moveStory(1)}/>
          <div className="story-reactions">{["❤️","😂","😮","😢","👍"].map(emoji=><button key={emoji} className={storyReaction===emoji?"chosen":""} onClick={()=>reactToStory(stories[activeStoryIndex],emoji)}>{emoji}</button>)}</div>
          {storyReaction&&<span className="story-reaction-feedback">{storyReaction} Reaction selected</span>}
        </div>
        <div className="story-viewer-foot"><span>{activeStoryIndex+1} / {stories.length}</span><span>Tap right side for next story</span></div>
      </div>
    </div>}
    {authOpen&&<AuthModal mode={authMode} setMode={setAuthMode} onClose={()=>setAuthOpen(false)} onSubmit={authSubmit} busy={authBusy} error={authError} message={authMessage} name={authName} setName={setAuthName} email={email} setEmail={setEmail} password={password} setPassword={setPassword}/>}
  </div>;
}
