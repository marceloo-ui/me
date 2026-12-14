
async function initComments() {
  const form = document.getElementById("comment-form");
  const list = document.getElementById("comment-list");
  const msg = document.getElementById("comment-msg");
  if (!form || !list) return;
  const button = form.querySelector("button");
  button.disabled = true;
  form.addEventListener("submit", (e) => e.preventDefault());

  try {
    const base = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}`;
    const [{ initializeApp, getApps, getApp }, db_] = await Promise.all([
      import(`${base}/firebase-app.js`),
      import(`${base}/firebase-database.js`),
    ]);
    const { getDatabase, ref, push, set, onValue, query, limitToLast, serverTimestamp } = db_;
    const app = getApps().length ? getApp() : initializeApp(FIREBASE_CONFIG);
    const commentsRef = ref(getDatabase(app), "comments");

    onValue(
      query(commentsRef, limitToLast(50)),
      (snap) => {
        const items = [];
        snap.forEach((child) => { items.push(child.val()); });
        list.replaceChildren(
          ...items.reverse().map((c) => {
            const li = document.createElement("li");
            const name = document.createElement("strong");
            const date = document.createElement("time");
            const text = document.createElement("p");
            // textContent keeps visitors from injecting HTML
            name.textContent = c.name;
            date.textContent = new Date(c.time).toLocaleDateString();
            text.textContent = c.text;
            li.append(name, date, text);
            return li;
          })
        );
        if (!items.length) list.textContent = "no comments yet, be the first ✦";
      },
      (err) => {
        console.error(err);
        msg.textContent = "couldn't load comments.";
      }
    );

    button.disabled = false;
    form.addEventListener("submit", async () => {
      const name = form.elements.name.value.trim();
      const text = form.elements.text.value.trim();
      if (!name || !text) {
        msg.textContent = "write a name and a comment first.";
        return;
      }
      button.disabled = true;
      msg.textContent = "";
      try {
        await set(push(commentsRef), { name, text, time: serverTimestamp() });
        form.elements.text.value = "";
      } catch (err) {
        console.error(err);
        msg.textContent = "couldn't post, try again.";
      }
      button.disabled = false;
    });
  } catch (err) {
    console.error(err);
    msg.textContent = "comments are unavailable right now.";
  }
}
initComments();