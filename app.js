const express = require('express');
const app = express();
const usermodel = require("./models/user");
const postmodel = require("./models/posts");
const cookieparser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const path=require('path')
const crypto=require('crypto')
const upload=require('./config/multerconfig')  

app.set("view engine", "ejs");
app.use(express.json());
app.use(cookieparser());
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));


app.get('/', (req, res) => {
  res.render("index");
});

app.get('/profile/upload', (req, res) => {
  res.render("uploaddp")
});


app.post('/upload',isloggedin,upload.single("image"), async (req, res) => {
     let user= await usermodel.findOne({email:req.user.email})
     user.profilepic=req.file.filename
     await user.save();
     res.redirect('/profile')
});

app.get('/uploaddp', (req, res) => {
  res.render("uploaddp");
});


app.get('/profile', isloggedin, async (req, res) => {
  let user = await usermodel.findOne({ email: req.user.email }).populate("posts");
  res.render("profile", { user, posts: user.posts });
});

app.get('/like/:id', isloggedin, async (req, res) => {
  let post = await postmodel.findOne({ _id: req.params.id });

  if (post.likes.includes(req.user.userid)) {
    post.likes.pull(req.user.userid);
  } else {
    post.likes.push(req.user.userid);
  }

  await post.save();
  res.redirect('/profile');
});

app.get('/edit/:id', isloggedin, async (req, res) => {
  let post = await postmodel.findOne({ _id: req.params.id });
    res.render("editpost", { post });
});

app.post('/edit/:id', isloggedin, async (req, res) => {
  let post = await postmodel.findOneAndUpdate({ _id: req.params.id },{content: req.body.content}, { new: true });
    res.redirect('/profile');
});


app.get('/delete/:id', isloggedin, async (req, res) => {
  const postid = req.params.id;
  await postmodel.findByIdAndDelete(postid);
  console.log(`Post ${postid} deleted`);
  res.redirect('/profile');
});

app.post('/post', isloggedin, async (req, res) => {
  let user = await usermodel.findOne({ email: req.user.email });
  let { content } = req.body;

  let post = await postmodel.create({
    user: user._id,
    content
  });

  user.posts.push(post._id);
  await user.save();
  res.redirect('/profile');
});

app.post('/register', async (req, res) => {
  let { username, name, age, email, password } = req.body;
  let user = await usermodel.findOne({ email });
  if (user) return res.send("User already exists");

  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(password, salt);

  user = await usermodel.create({
    username, name, age, email, password: hash
  });

  const token = jwt.sign({ email, userid: user._id }, "shhh");
  res.cookie("token", token);
  res.redirect('/login');
});


app.get('/login', (req, res) => {
  res.render("login");
});

app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await usermodel.findOne({ email });
  if (!user) return res.send("User not found");

  const valid = await bcrypt.compare(password, user.password);
  if (valid) {
    const token = jwt.sign({ email, userid: user._id }, "shhh");
    res.cookie("token", token);
    res.redirect('/profile');
  } else {
    res.redirect('/login');
  }
});

app.get('/logout', (req, res) => {
  res.cookie("token", "");
  res.redirect('/login');
});

function isloggedin(req, res, next) {
  if (!req.cookies.token) return res.redirect('/login');
  try {
    const data = jwt.verify(req.cookies.token, "shhh");
    req.user = data;
    next();
  } catch {
    res.redirect('/login');
  }
}

app.listen(4000, () => console.log("Server running on http://localhost:4000"));
