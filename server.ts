import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase body limit to support base64 image uploads
app.use(express.json({ limit: '20mb' }));

// Paths for local database fallback
const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");

// Ensure directories exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Default initial DB state
const defaultDB = {
  settings: {
    banner_title: "تصاميم وقصّ الفينيل بدقة كتر لجميع مناسباتكم",
    banner_description: "في ذكريات عروس، نصنع الفن يدوياً بالطلب! اختر صندوقك، درع الأكريليك، أو إكسسوارات حفل زفافك وسنقوم بقص وتثبيت الفينيل بالأسماء والتصاميم التي تعشقها.",
    slider_images: [
      "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=1200&q=80"
    ],
    footer_text: "© 2026 ذكريات عروس. جميع الحقوق محفوظة. صُنع بكل حب.",
    footer_links: [
      { name: "الرئيسية", url: "/" },
      { name: "تتبع طلبك", url: "/#track" },
      { name: "تواصل معنا", url: "https://wa.me/963900000000" }
    ]
  },
  collections: [
    {
      id: "coll-1",
      name: "مجموعات زفاف كلاسيكية",
      image_url: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=600&q=80",
      created_at: new Date().toISOString()
    },
    {
      id: "coll-2",
      name: "علب وصناديق المهر",
      image_url: "https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?auto=format&fit=crop&w=600&q=80",
      created_at: new Date().toISOString()
    }
  ],
  products: [
    {
      id: "prod-1",
      name: "درع أكريليك زفاف فاخر",
      description: "درع من الأكريليك الفاخر المقاوم للكسر، يتم قصه بدقة عالية بالاسم والتاريخ حسب رغبتكم. مناسب للتقديم أو التزيين.",
      price: 150000,
      collection_id: "coll-1",
      images: [
        "https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?auto=format&fit=crop&w=800&q=80"
      ],
      sizes: [
        { name: "صغير (20x15 سم)", additional_price: 0 },
        { name: "وسط (30x20 سم)", additional_price: 25000 },
        { name: "كبير (40x30 سم)", additional_price: 60000 }
      ],
      colors: [
        { name: "ذهبي ميرور", image_url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=100&q=80", additional_price: 10000 },
        { name: "فضي براق", image_url: "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=100&q=80", additional_price: 5000 },
        { name: "أبيض ناصع", image_url: "https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=100&q=80", additional_price: 0 }
      ],
      created_at: new Date().toISOString()
    },
    {
      id: "prod-2",
      name: "صندوق المهر والشبكة الخشبي",
      description: "صندوق خشبي مخصص لحفظ شبكة العروس والمهر، مغطى بالجلد المخملي ومزين باسم العروسين من الفينيل الذهبي اللامع.",
      price: 280000,
      collection_id: "coll-2",
      images: [
        "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=800&q=80"
      ],
      sizes: [
        { name: "قياس موحد", additional_price: 0 }
      ],
      colors: [
        { name: "ذهبي ملكي", image_url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=100&q=80", additional_price: 0 },
        { name: "خمري مخملي", image_url: "https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=100&q=80", additional_price: 15000 }
      ],
      created_at: new Date().toISOString()
    }
  ],
  orders: []
};

// Initialize DB file if not exists
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify(defaultDB, null, 2), "utf-8");
}

// Read database helper
function readLocalDB() {
  try {
    const data = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Error reading local DB:", err);
    return defaultDB;
  }
}

// Write database helper
function writeLocalDB(data: any) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing local DB:", err);
  }
}

// Supabase client initialization
let rawUrl = (process.env.SUPABASE_URL || "").trim();
if (rawUrl.endsWith("/rest/v1/")) {
  rawUrl = rawUrl.substring(0, rawUrl.length - 9);
} else if (rawUrl.endsWith("/rest/v1")) {
  rawUrl = rawUrl.substring(0, rawUrl.length - 8);
}
if (rawUrl.endsWith("/")) {
  rawUrl = rawUrl.substring(0, rawUrl.length - 1);
}

const SUPABASE_URL = rawUrl;
const SUPABASE_ANON_KEY = (process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_KEY || "").trim();
const isSupabaseEnabled = SUPABASE_URL && SUPABASE_ANON_KEY;

let supabase: any = null;
if (isSupabaseEnabled) {
  try {
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    console.log("Supabase Integration Activated successfully with URL:", SUPABASE_URL);
  } catch (err) {
    console.error("Failed to initialize Supabase client:", err);
  }
} else {
  console.log("Using Local JSON Database Engine (no Supabase credentials provided).");
}

// Helper to check connection status
app.get("/api/supabase-status", (req, res) => {
  res.json({
    enabled: !!isSupabaseEnabled,
    url: SUPABASE_URL ? `${SUPABASE_URL.substring(0, 15)}...` : null,
  });
});

// BASE64 Upload API
app.post("/api/upload", async (req, res) => {
  try {
    const { filename, base64, contentType } = req.body;
    if (!filename || !base64) {
      return res.status(400).json({ error: "Filename and base64 data are required" });
    }

    const cleanBase64 = base64.replace(/^data:image\/\w+;base64,/, "");
    const ext = path.extname(filename) || ".png";
    const uniqueFilename = `${Date.now()}-${Math.floor(Math.random() * 10000)}${ext}`;

    // If Supabase is active, try uploading to Storage
    if (isSupabaseEnabled && supabase) {
      try {
        const buffer = Buffer.from(cleanBase64, "base64");
        // Upload to a public bucket named "uploads"
        const { data, error } = await supabase.storage
          .from("uploads")
          .upload(uniqueFilename, buffer, {
            contentType: contentType || "image/png",
            upsert: true,
          });

        if (error) {
          throw error;
        }

        const { data: publicUrlData } = supabase.storage
          .from("uploads")
          .getPublicUrl(uniqueFilename);

        return res.json({ url: publicUrlData.publicUrl, source: "supabase" });
      } catch (sbError: any) {
        console.error("Supabase Storage Upload failed, falling back to local storage:", sbError.message || sbError);
      }
    }

    // Fallback or default local storage
    const buffer = Buffer.from(cleanBase64, "base64");
    const filePath = path.join(UPLOADS_DIR, uniqueFilename);
    fs.writeFileSync(filePath, buffer);

    // Dynamic app url or absolute URL
    const publicUrl = `/uploads/${uniqueFilename}`;
    res.json({ url: publicUrl, source: "local" });
  } catch (err: any) {
    console.error("Upload handler error:", err);
    res.status(500).json({ error: "Failed to upload file: " + err.message });
  }
});

// STORE SETTINGS API
app.get("/api/settings", async (req, res) => {
  if (isSupabaseEnabled && supabase) {
    try {
      const { data, error } = await supabase
        .from("settings")
        .select("*")
        .eq("id", "main_settings")
        .single();
      if (!error && data) {
        return res.json(data);
      }
    } catch (e) {
      console.warn("Supabase settings fetch error, using local fallback:", e);
    }
  }
  
  const db = readLocalDB();
  res.json(db.settings);
});

app.post("/api/settings", async (req, res) => {
  const updatedSettings = req.body;
  if (isSupabaseEnabled && supabase) {
    try {
      const { error } = await supabase
        .from("settings")
        .upsert({ id: "main_settings", ...updatedSettings, updated_at: new Date().toISOString() });
      if (!error) {
        return res.json({ success: true, settings: updatedSettings });
      } else {
        console.error("Supabase settings update error:", error);
        return res.status(500).json({ error: error.message || "Failed to save settings to Supabase" });
      }
    } catch (e: any) {
      console.warn("Supabase settings update error:", e);
      return res.status(500).json({ error: e.message || "Failed to connect to Supabase to update settings" });
    }
  }

  const db = readLocalDB();
  db.settings = { ...db.settings, ...updatedSettings };
  writeLocalDB(db);
  res.json({ success: true, settings: db.settings });
});

// COLLECTIONS API
app.get("/api/collections", async (req, res) => {
  if (isSupabaseEnabled && supabase) {
    try {
      const { data, error } = await supabase
        .from("collections")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && data) {
        return res.json(data);
      }
    } catch (e) {
      console.warn("Supabase collections fetch error, using local fallback:", e);
    }
  }

  const db = readLocalDB();
  res.json(db.collections);
});

app.post("/api/collections", async (req, res) => {
  const newCollection = {
    id: req.body.id || `coll-${Date.now()}`,
    name: req.body.name,
    image_url: req.body.image_url,
    created_at: new Date().toISOString()
  };

  if (isSupabaseEnabled && supabase) {
    try {
      const { error } = await supabase
        .from("collections")
        .insert(newCollection);
      if (!error) {
        return res.json(newCollection);
      }
      console.error("Supabase collection insert error:", error);
      return res.status(500).json({ error: error.message || "Failed to save collection to Supabase" });
    } catch (e: any) {
      console.warn("Supabase collection insert error:", e);
      return res.status(500).json({ error: e.message || "Failed to connect to Supabase to save collection" });
    }
  }

  const db = readLocalDB();
  db.collections.push(newCollection);
  writeLocalDB(db);
  res.json(newCollection);
});

app.put("/api/collections/:id", async (req, res) => {
  const id = req.params.id;
  const updatedData = {
    name: req.body.name,
    image_url: req.body.image_url
  };

  if (isSupabaseEnabled && supabase) {
    try {
      const { error } = await supabase
        .from("collections")
        .update(updatedData)
        .eq("id", id);
      if (!error) {
        return res.json({ id, ...updatedData });
      }
      console.error("Supabase collection update error:", error);
      return res.status(500).json({ error: error.message || "Failed to update collection in Supabase" });
    } catch (e: any) {
      console.warn("Supabase collection update error, using local fallback:", e);
      return res.status(500).json({ error: e.message || "Failed to connect to Supabase to update collection" });
    }
  }

  const db = readLocalDB();
  const idx = db.collections.findIndex((c: any) => c.id === id);
  if (idx !== -1) {
    db.collections[idx] = { ...db.collections[idx], ...updatedData };
    writeLocalDB(db);
    return res.json(db.collections[idx]);
  }
  res.status(404).json({ error: "Collection not found" });
});

app.delete("/api/collections/:id", async (req, res) => {
  const id = req.params.id;

  if (isSupabaseEnabled && supabase) {
    try {
      const { error } = await supabase
        .from("collections")
        .delete()
        .eq("id", id);
      if (!error) {
        return res.json({ success: true });
      }
      console.error("Supabase collection delete error:", error);
      return res.status(500).json({ error: error.message || "Failed to delete collection from Supabase" });
    } catch (e: any) {
      console.warn("Supabase collection delete error, using local fallback:", e);
      return res.status(500).json({ error: e.message || "Failed to connect to Supabase to delete collection" });
    }
  }

  const db = readLocalDB();
  db.collections = db.collections.filter((c: any) => c.id !== id);
  // Unset collection_id in products
  db.products = db.products.map((p: any) => p.collection_id === id ? { ...p, collection_id: null } : p);
  writeLocalDB(db);
  res.json({ success: true });
});

// PRODUCTS API
app.get("/api/products", async (req, res) => {
  if (isSupabaseEnabled && supabase) {
    try {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && data) {
        return res.json(data);
      }
    } catch (e) {
      console.warn("Supabase products fetch error, using local fallback:", e);
    }
  }

  const db = readLocalDB();
  res.json(db.products);
});

app.post("/api/products", async (req, res) => {
  const newProduct = {
    id: req.body.id || `prod-${Date.now()}`,
    name: req.body.name,
    description: req.body.description,
    price: Number(req.body.price),
    collection_id: req.body.collection_id || null,
    images: Array.isArray(req.body.images) ? req.body.images : [],
    sizes: Array.isArray(req.body.sizes) ? req.body.sizes : [],
    colors: Array.isArray(req.body.colors) ? req.body.colors : [],
    created_at: new Date().toISOString()
  };

  if (isSupabaseEnabled && supabase) {
    try {
      const { error } = await supabase
        .from("products")
        .insert(newProduct);
      if (!error) {
        return res.json(newProduct);
      }
      console.error("Supabase product insert error:", error);
      return res.status(500).json({ error: error.message || "Failed to save product to Supabase" });
    } catch (e: any) {
      console.warn("Supabase product insert error, using local fallback:", e);
      return res.status(500).json({ error: e.message || "Failed to connect to Supabase to save product" });
    }
  }

  const db = readLocalDB();
  db.products.push(newProduct);
  writeLocalDB(db);
  res.json(newProduct);
});

app.put("/api/products/:id", async (req, res) => {
  const id = req.params.id;
  const updatedProduct = {
    name: req.body.name,
    description: req.body.description,
    price: Number(req.body.price),
    collection_id: req.body.collection_id || null,
    images: Array.isArray(req.body.images) ? req.body.images : [],
    sizes: Array.isArray(req.body.sizes) ? req.body.sizes : [],
    colors: Array.isArray(req.body.colors) ? req.body.colors : []
  };

  if (isSupabaseEnabled && supabase) {
    try {
      const { error } = await supabase
        .from("products")
        .update(updatedProduct)
        .eq("id", id);
      if (!error) {
        return res.json({ id, ...updatedProduct });
      }
      console.error("Supabase product update error:", error);
      return res.status(500).json({ error: error.message || "Failed to update product in Supabase" });
    } catch (e: any) {
      console.warn("Supabase product update error, using local fallback:", e);
      return res.status(500).json({ error: e.message || "Failed to connect to Supabase to update product" });
    }
  }

  const db = readLocalDB();
  const idx = db.products.findIndex((p: any) => p.id === id);
  if (idx !== -1) {
    db.products[idx] = { ...db.products[idx], ...updatedProduct };
    writeLocalDB(db);
    return res.json(db.products[idx]);
  }
  res.status(404).json({ error: "Product not found" });
});

app.delete("/api/products/:id", async (req, res) => {
  const id = req.params.id;

  if (isSupabaseEnabled && supabase) {
    try {
      const { error } = await supabase
        .from("products")
        .delete()
        .eq("id", id);
      if (!error) {
        return res.json({ success: true });
      }
      console.error("Supabase product delete error:", error);
      return res.status(500).json({ error: error.message || "Failed to delete product from Supabase" });
    } catch (e: any) {
      console.warn("Supabase product delete error, using local fallback:", e);
      return res.status(500).json({ error: e.message || "Failed to connect to Supabase to delete product" });
    }
  }

  const db = readLocalDB();
  db.products = db.products.filter((p: any) => p.id !== id);
  writeLocalDB(db);
  res.json({ success: true });
});

// ORDERS API
app.get("/api/orders", async (req, res) => {
  if (isSupabaseEnabled && supabase) {
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && data) {
        return res.json(data);
      }
    } catch (e) {
      console.warn("Supabase orders fetch error, using local fallback:", e);
    }
  }

  const db = readLocalDB();
  res.json(db.orders);
});

// Get/Track order by Phone Number
app.get("/api/orders/track/:phone", async (req, res) => {
  const phone = req.params.phone.trim();
  if (isSupabaseEnabled && supabase) {
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("customer_phone", phone)
        .order("created_at", { ascending: false });
      if (!error && data) {
        return res.json(data);
      }
    } catch (e) {
      console.warn("Supabase order tracking error, using local fallback:", e);
    }
  }

  const db = readLocalDB();
  const customerOrders = db.orders.filter((o: any) => {
    // Strip non-digits from both sides or just standard match
    const p1 = o.customer_phone.replace(/\D/g, "");
    const p2 = phone.replace(/\D/g, "");
    return p1.includes(p2) || p2.includes(p1) || o.customer_phone === phone;
  });
  res.json(customerOrders);
});

app.post("/api/orders", async (req, res) => {
  const db = readLocalDB();
  
  // Custom Serial Serializer, e.g. ZA-1001, ZA-1002
  const nextNumber = db.orders.length + 1001;
  const orderId = `ZA-${nextNumber}`;

  const newOrder = {
    id: orderId,
    customer_name: req.body.customer_name,
    customer_phone: req.body.customer_phone,
    product_id: req.body.product_id,
    product_name: req.body.product_name,
    selected_size: req.body.selected_size,
    selected_color_name: req.body.selected_color_name,
    selected_color_image: req.body.selected_color_image,
    cut_text: req.body.cut_text,
    with_diacritics: !!req.body.with_diacritics,
    base_price: Number(req.body.base_price),
    additional_price: Number(req.body.additional_price),
    total_price: Number(req.body.total_price),
    status: req.body.status || 'قيد الانتظار',
    created_at: new Date().toISOString()
  };

  if (isSupabaseEnabled && supabase) {
    try {
      const { error } = await supabase
        .from("orders")
        .insert(newOrder);
      if (!error) {
        // Save to local too just as a mirrored cache
        db.orders.push(newOrder);
        writeLocalDB(db);
        return res.json(newOrder);
      }
      console.error("Supabase order insert error:", error);
    } catch (e) {
      console.warn("Supabase order insert error, using local fallback:", e);
    }
  }

  db.orders.push(newOrder);
  writeLocalDB(db);
  res.json(newOrder);
});

app.post("/api/orders/bulk", async (req, res) => {
  const db = readLocalDB();
  const { customer_name, customer_phone, items } = req.body;

  if (!customer_name || !customer_phone || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "معلومات العميل أو عناصر السلة غير مكتملة." });
  }

  const createdOrders = [];
  const startNumber = db.orders.length + 1001;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const qtySuffix = item.quantity > 1 ? ` (العدد: ${item.quantity})` : '';
    
    const newOrder = {
      id: `ZA-${startNumber + i}`,
      customer_name: customer_name,
      customer_phone: customer_phone,
      product_id: item.product_id,
      product_name: `${item.product_name}${qtySuffix}`,
      selected_size: item.selected_size,
      selected_color_name: item.selected_color_name,
      selected_color_image: item.selected_color_image,
      cut_text: item.cut_text,
      with_diacritics: !!item.with_diacritics,
      base_price: Number(item.base_price),
      additional_price: Number(item.additional_price),
      total_price: Number(item.total_price),
      status: 'قيد الانتظار',
      created_at: new Date().toISOString()
    };

    createdOrders.push(newOrder);
  }

  if (isSupabaseEnabled && supabase) {
    try {
      const { error } = await supabase
        .from("orders")
        .insert(createdOrders);
      if (!error) {
        db.orders.push(...createdOrders);
        writeLocalDB(db);
        return res.json({ success: true, orders: createdOrders });
      }
      console.error("Supabase bulk orders insert error:", error);
      return res.status(500).json({ error: error.message || "Failed to save bulk orders to Supabase" });
    } catch (e: any) {
      console.warn("Supabase bulk orders insert error:", e);
      return res.status(500).json({ error: e.message || "Failed to connect to Supabase for bulk orders" });
    }
  }

  db.orders.push(...createdOrders);
  writeLocalDB(db);
  res.json({ success: true, orders: createdOrders });
});

app.put("/api/orders/:id", async (req, res) => {
  const id = req.params.id;
  const { status } = req.body;

  if (isSupabaseEnabled && supabase) {
    try {
      const { error } = await supabase
        .from("orders")
        .update({ status })
        .eq("id", id);
      if (!error) {
        // Mirrored local update
        const db = readLocalDB();
        const idx = db.orders.findIndex((o: any) => o.id === id);
        if (idx !== -1) {
          db.orders[idx].status = status;
          writeLocalDB(db);
        }
        return res.json({ id, status });
      }
      console.error("Supabase order update status error:", error);
    } catch (e) {
      console.warn("Supabase order update error, using local fallback:", e);
    }
  }

  const db = readLocalDB();
  const idx = db.orders.findIndex((o: any) => o.id === id);
  if (idx !== -1) {
    db.orders[idx].status = status;
    writeLocalDB(db);
    return res.json(db.orders[idx]);
  }
  res.status(404).json({ error: "Order not found" });
});

app.delete("/api/orders/:id", async (req, res) => {
  const id = req.params.id;

  if (isSupabaseEnabled && supabase) {
    try {
      const { error } = await supabase
        .from("orders")
        .delete()
        .eq("id", id);
      if (!error) {
        // Mirrored local update
        const db = readLocalDB();
        db.orders = db.orders.filter((o: any) => o.id !== id);
        writeLocalDB(db);
        return res.json({ success: true });
      }
      console.error("Supabase order delete error:", error);
    } catch (e) {
      console.warn("Supabase order delete error, using local fallback:", e);
    }
  }

  const db = readLocalDB();
  db.orders = db.orders.filter((o: any) => o.id !== id);
  writeLocalDB(db);
  res.json({ success: true });
});


// Serve uploaded static files
app.use("/uploads", express.static(UPLOADS_DIR));

// Integrate Vite Middleware for dev or serve dist in prod
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Uploaded assets directory is at public/uploads/`);
  });
}

startServer();
