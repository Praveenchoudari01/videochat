let localStream;
let remoteStream;
let peer;
let ws;
let micEnabled = true;
let camEnabled = true;

const localVideo = document.getElementById("localVideo");
const remoteVideo = document.getElementById("remoteVideo");

async function startMedia() {
  localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
  localVideo.srcObject = localStream;
  console.log("✅ Local media started");
}

function createPeerConnection() {
  peer = new RTCPeerConnection({
    iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
  });

  peer.ontrack = (event) => {
    if (!remoteStream) {
      remoteStream = new MediaStream();
      remoteVideo.srcObject = remoteStream;
    }
    remoteStream.addTrack(event.track);
    console.log("📡 Remote track added");
  };

  peer.onicecandidate = (event) => {
    if (event.candidate) {
      ws.send(JSON.stringify({ type: "candidate", candidate: event.candidate }));
      console.log("❄️ Sent ICE candidate");
    }
  };

  localStream.getTracks().forEach(track => peer.addTrack(track, localStream));
}

function connectWebSocket() {
  // const ws = new WebSocket("wss://21d3-2401-4900-60ed-a1f7-a951-54c6-3194-39e1.ngrok-free.app");
 // Replace with your server IP if needed
 ws = new WebSocket("wss://prv.wistwin.in/ws/");


  ws.onopen = async () => {
    console.log("🔌 WebSocket connected");
    createPeerConnection();

    if (location.hash === "#caller") {
      alert("📞 Waiting for the second user to join...");
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      ws.send(JSON.stringify({ type: "offer", offer }));
      console.log("📨 Sent offer");
    } else {
      alert("👋 Joined as second user. Waiting for offer...");
    }
  };

  ws.onmessage = async (message) => {
    const data = JSON.parse(message.data);

    if (data.type === "offer") {
      alert("📨 Received offer. Sending answer...");
      await peer.setRemoteDescription(new RTCSessionDescription(data.offer));
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);
      ws.send(JSON.stringify({ type: "answer", answer }));
      console.log("✅ Sent answer");
    }

    if (data.type === "answer") {
      alert("✅ Received answer from second user");
      await peer.setRemoteDescription(new RTCSessionDescription(data.answer));
    }

    if (data.type === "candidate") {
      try {
        await peer.addIceCandidate(new RTCIceCandidate(data.candidate));
        console.log("❄️ Received ICE candidate");
      } catch (e) {
        console.error("ICE error", e);
      }
    }
  };

  ws.onclose = () => {
    console.log("🔌 WebSocket disconnected");
    alert("Connection closed.");
  };
}

function toggleMic() {
  micEnabled = !micEnabled;
  localStream.getAudioTracks().forEach(track => track.enabled = micEnabled);
  alert(`🎤 Microphone ${micEnabled ? "enabled" : "disabled"}`);
}

function toggleCamera() {
  camEnabled = !camEnabled;
  localStream.getVideoTracks().forEach(track => track.enabled = camEnabled);
  alert(`📷 Camera ${camEnabled ? "enabled" : "disabled"}`);
}

function hangUp() {
  if (peer) {
    peer.getSenders().forEach(sender => sender.track?.stop());
    peer.close();
    peer = null;
  }

  if (ws) {
    ws.close();
    ws = null;
  }

  localVideo.srcObject = null;
  remoteVideo.srcObject = null;
  alert("📴 Call ended.");
}

async function reconnect() {
  await startMedia();
  connectWebSocket();
  alert("🔁 Reconnecting...");
}

// Start everything
startMedia().then(connectWebSocket);
