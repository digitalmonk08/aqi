const express = require("express");
const admin = require("firebase-admin");
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors());

// Firebase init
const serviceAccount = require("./firebase.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();


// =============================
// 1. GET ALL SENSOR DATA
// =============================
app.get("/sensor-data", async (req, res) => {
  try {
    const snapshot = await db.collection("sensor_data").get();

    const data = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.json({
      status: "success",
      count: data.length,
      data: data
    });

  } catch (error) {
    res.json({ status: "error", message: error.message });
  }
});


// =============================
// 2. GET LATEST SENSOR DATA
// =============================
app.get("/sensor-data/latest", async (req, res) => {
  try {
    const snapshot = await db
      .collection("sensor_data")
      .orderBy("time", "desc")
      .limit(1)
      .get();

    if (snapshot.empty) {
      return res.json({ status: "error", message: "No records" });
    }

    const latest = snapshot.docs[0].data();
    res.json({
      status: "success",
      data: latest
    });

  } catch (error) {
    res.json({ status: "error", message: error.message });
  }
});


// =============================
// 3. SAVE SENSOR DATA
// =============================
app.post("/sensor-data", async (req, res) => {

  try {

    const data = req.body;

    const record = {
      pm1: data.pm1 || 0,
      pm25: data.pm25 || 0,
      pm10: data.pm10 || 0,
      mac: data.mac || "",
      fw: data.fw || "",
      ts: data.ts || new Date().toISOString(),
      time: new Date().toISOString()
    };

    await db.collection("sensor_data").add(record);

    res.json({
      status: "success",
      message: "Data saved"
    });

  } catch (error) {
    res.json({ status: "error", message: error.message });
  }
});


// =============================
// 4. SAVE RESET COMMAND
// =============================
app.get("/reset-command", async (req, res) => {

  const command = req.query.command;

  if (!command) {
    return res.json({
      status: "error",
      message: "command required"
    });
  }

  const data = {
    command: command,
    time: new Date().toISOString()
  };

  await db.collection("commands").doc("reset").set(data);

  res.json({
    status: "success",
    saved_command: command
  });
});

app.get("/get-command", async (req, res) => {

  try {

    const doc = await db.collection("commands").doc("reset").get();

    if (!doc.exists) {
      return res.json({
        status: "error",
        message: "No command found"
      });
    }

    res.json({
      status: "success",
      data: doc.data()
    });

  } catch (error) {
    res.json({
      status: "error",
      message: error.message
    });
  }

});
// =============================

app.listen(3000, () => {
  console.log("Server running on port 3000");
});