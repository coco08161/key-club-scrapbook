/* Starter content. The site shows this until the database is connected.
   setup.sql puts the same content into the database, and from then on officers edit it in the dashboard, not here. */
(function () {
  var art = function (n) { return "assets/art/" + n + ".webp"; };
  var pic = function (n, caption, alt) { return { src: art(n), caption: caption, alt: alt }; };

  var content = {
    settings: {
      school: "Barbara Goleman Sr. High School",
      year: "2026–2027",
      sample_note: true,
      footer: "A student-led service club, part of Key Club International."
    },
    cover: {
      title: "KEY CLUB",
      welcome_title: "Welcome to our scrapbook!",
      welcome: "This is where our club keeps its year: the projects we worked on, the people we met and the plans we are making next. Open it up and look around.",
      button: "Open the Scrapbook",
      photos: [
        pic("team", "the whole crew", "Paper cut-out of five club members standing together"),
        pic("cleanup", "beach day!", "Paper cut-out of a beach with a trash bag and a grabber tool"),
        pic("food", "food drive", "Paper cut-out of a donation box full of food")
      ],
      focus_title: "What our club is about",
      focus: [
        { title: "Service", text: "We give our time to our homes, our school and our community." },
        { title: "Leadership", text: "Students run this club. Members plan projects and lead them." },
        { title: "Community", text: "We work beside neighbors, local groups and other Key Clubs." }
      ]
    },
    about: {
      title: "Who We Are",
      intro_title: "What is Key Club?",
      intro: "Key Club International is a service organization led by high school students. It began in 1925 at Sacramento High School in California, with 11 students and the help of a local Kiwanis club.\n\nToday there are Key Clubs in many countries. Each one looks at what its own school and town need, then goes out and helps.",
      photo: [pic("team", "service starts with us", "Paper cut-out of five club members standing together")],
      mission_title: "Our mission",
      mission: "Key Club gives students chances to serve others, build character and learn to lead.",
      values_title: "What we value",
      values: [
        { title: "Leadership", text: "Step up, make a plan and bring people with you." },
        { title: "Character building", text: "Do the right thing, even when it is the harder thing." },
        { title: "Caring", text: "Notice what people need and treat them with kindness." },
        { title: "Inclusiveness", text: "Everyone who wants to help belongs here." }
      ],
      promotes_title: "How Key Club helps us grow",
      promotes: [
        { title: "Leadership", text: "Members run meetings, manage projects and speak up for causes they care about. Officers are elected by students." },
        { title: "Service", text: "Members aim for at least 50 hours of service a year for their home, school and community." },
        { title: "Community involvement", text: "Projects connect us with food banks, parks, schools, senior centers and our sponsoring Kiwanis club." }
      ],
      volunteer_title: "Why volunteering matters",
      volunteer: "One person picking up trash cleans a small patch of sand. Thirty people clean the whole beach. Volunteering turns small efforts into something a town can feel, and it changes the volunteer too: you learn new skills, meet new people and see your community up close.",
      expect_title: "What to expect as a member",
      expect: [
        "Regular meetings with updates, sign-ups and time with friends",
        "Service projects all year, on weekdays and weekends",
        "Service hours you can record for school and applications",
        "Chances to lead a project or run for office",
        "Division and district events with other Key Clubs"
      ],
      join_title: "How to get involved",
      join: [
        { title: "Come to a meeting", text: "Any student who wants to serve is welcome. Bring a friend." },
        { title: "Fill out the form", text: "Ask an officer or the faculty advisor for the membership form." },
        { title: "Pay your dues", text: "Dues keep your membership active for the year. Ask us if cost is a problem." },
        { title: "Sign up for a project", text: "Pick one from the calendar and show up ready to help." }
      ]
    },
    what_we_do: {
      title: "What We Do",
      intro: "Every project starts with a need we noticed. These are the kinds of work our members take on.",
      items: [
        { title: "Community service projects", text: "Hands-on help for neighbors, parks and local groups.", image: art("cards") },
        { title: "Fundraising initiatives", text: "Bake sales and events that pay for causes we choose together.", image: art("bake") },
        { title: "Environmental cleanups", text: "Clearing litter from beaches, trails and streets.", image: art("cleanup") },
        { title: "School improvement projects", text: "Murals, repairs and fresh paint where our school needs it.", image: art("paint") },
        { title: "Charity events and donation drives", text: "Collecting food, clothes, toys and supplies for families.", image: art("food") },
        { title: "Community outreach", text: "Gardens, reading buddies and visits with senior neighbors.", image: art("garden") },
        { title: "Leadership development", text: "Workshops and real practice running a team.", image: art("meeting") },
        { title: "District and divisional events", text: "Rallies and conventions with Key Clubs from other schools.", image: art("convention") }
      ]
    },
    pledge: {
      title: "The Key Club Pledge",
      lines: [
        "I pledge, on my honor,",
        "to uphold the Objects of Key Club International;",
        "to build my home, school and community;",
        "to serve my nation and world;",
        "and combat all forces which tend to undermine these institutions."
      ],
      note: "We say it together at our meetings."
    },
    chapter: {
      title: "Our Chapter",
      name: "Barbara Goleman Sr. High School Key Club",
      meetings: "Add your meeting days and time",
      room: "Add your room number",
      advisor: "Add your faculty advisor's name",
      kiwanis: "Add your sponsoring Kiwanis club",
      membership: "Open to every student. Ask an officer for the form and this year's dues.",
      email: "",
      instagram: ""
    },
    events_page: { title: "Our Memories", intro: "Every project gets a page. Flip through what we did, why we did it and what changed because of it." },
    calendar_page: { title: "Our Schedule", intro: "Tap any day to see what is happening." },
    officers_page: { title: "Meet Our Team", intro: "These students plan our projects and run our meetings. Say hi when you see them." }
  };

  /* Sample dates follow today's date so the pages are never empty: m = months from now, d = day of the month */
  var events = [
    { m: -1, d: 14, title: "Beach Cleanup", category: "environment", location: "Add the place", description: "We spread out along the shore with bags and grabbers and worked our way back.", purpose: "Keep plastic out of the ocean and make the beach safer for everyone.", impact: "Add your real numbers here: bags filled, volunteers, hours served.", photos: [pic("cleanup", "before the crowd got here", "Paper cut-out of a beach with a trash bag"), pic("team", "sandy but happy", "Paper cut-out of club members")] },
    { m: -1, d: 6, title: "Fall Food Drive", category: "service", location: "Add the place", description: "Boxes in every hallway, then one long afternoon of sorting cans by date.", purpose: "Help local families have full shelves for the holidays.", impact: "Add how many items you collected and where they went.", photos: [pic("food", "box one of many", "Paper cut-out of a box full of food")] },
    { m: -2, d: 21, title: "Bake Sale for a Cause", category: "fundraiser", location: "Add the place", description: "Members baked, decorated and sold treats during lunch.", purpose: "Raise money for a cause our members voted on.", impact: "Add the amount you raised and who it helped.", photos: [pic("bake", "sold out by noon", "Paper cut-out of cupcakes and a coin jar"), pic("gifts", "what it paid for", "Paper cut-out of wrapped gifts")] },
    { m: -3, d: 17, title: "Campus Mural Day", category: "school", location: "Add the place", description: "A plain wall, a few buckets of paint and a sketch taped up for reference.", purpose: "Give a forgotten corner of campus some color.", impact: "Add who uses the space now.", photos: [pic("paint", "first coat", "Paper cut-out of a paint bucket and roller")] },
    { m: -3, d: 9, title: "Welcome Back Meeting", category: "club", location: "Add the room", description: "New members, old friends and the first sign-up sheet of the year.", purpose: "Welcome new members and plan the year together.", impact: "Add how many students joined.", photos: [pic("meeting", "so many ideas", "Paper cut-out of a checklist and a megaphone")] },
    { m: -8, d: 12, title: "Garden Build", category: "environment", location: "Add the place", description: "We built raised beds and filled them with flowers for pollinators.", purpose: "Grow something that lasts after we graduate.", impact: "Add what you planted and who cares for it.", photos: [pic("garden", "first blooms", "Paper cut-out of sunflowers in a planter"), pic("cards", "thank-you notes", "Paper cut-out of letters and a pencil")] }
  ];

  var calendar = [
    { m: 0, d: 6, title: "Club meeting", category: "meeting", start_time: "15:00", end_time: "16:00", location: "Add your room", description: "Project updates and sign-ups." },
    { m: 0, d: 20, title: "Club meeting", category: "meeting", start_time: "15:00", end_time: "16:00", location: "Add your room", description: "Committee time and planning." },
    { m: 0, d: 16, title: "Park cleanup", category: "volunteer", start_time: "09:00", end_time: "11:30", location: "Add the park", description: "Bring water and closed-toe shoes. Gloves and bags are provided." },
    { m: 0, d: 27, title: "Service hours due", category: "deadline", start_time: null, end_time: null, location: "", description: "Turn in your hours to the secretary." },
    { m: 0, d: 20, title: "Bake sale", category: "fundraiser", start_time: "11:30", end_time: "12:30", location: "Courtyard", description: "Drop off baked goods before first period." },
    { m: 1, d: 3, title: "Club meeting", category: "meeting", start_time: "15:00", end_time: "16:00", location: "Add your room", description: "" },
    { m: 1, d: 10, title: "School spirit night", category: "school", start_time: "18:00", end_time: "20:00", location: "Gym", description: "Come help run the welcome table." },
    { m: 1, d: 13, title: "Division rally", category: "district", start_time: "10:00", end_time: "14:00", location: "Add the place", description: "Meet Key Clubs from nearby schools." },
    { m: 1, d: 24, title: "Officer applications open", category: "keyclub", start_time: null, end_time: null, location: "", description: "Ask an officer what the job is really like." }
  ];

  var bio = " Add a short biography here.";
  var officers = [
    { name: "First Last", position: "President", bio: "Leads meetings and keeps every project moving." + bio, fun_fact: "Add a fun fact!", photo: art("portrait2"), sort: 1 },
    { name: "First Last", position: "Vice President", bio: "Works with every committee and steps in for the president." + bio, fun_fact: "Add a fun fact!", photo: art("portrait1"), sort: 2 },
    { name: "First Last", position: "Secretary", bio: "Keeps attendance, notes and service hours." + bio, fun_fact: "Add a fun fact!", photo: art("portrait3"), sort: 3 },
    { name: "First Last", position: "Treasurer", bio: "Tracks dues and fundraiser money." + bio, fun_fact: "Add a fun fact!", photo: art("portrait4"), sort: 4 },
    { name: "First Last", position: "Editor", bio: "Takes the photos and fills this scrapbook." + bio, fun_fact: "Add a fun fact!", photo: art("portrait1"), sort: 5 }
  ];

  var pages = [
    { slug: "thank-you", title: "Thank You Wall", subtitle: "The people who make our projects possible", body: "Use pages like this for anything that needs its own space: a big project, a convention trip or a thank-you to your seniors.\n\nEditors can add as many pages as they like from the dashboard.", photos: [pic("cards", "notes from our neighbors", "Paper cut-out of letters and a pencil"), pic("gifts", "wrapped with care", "Paper cut-out of wrapped gifts")], in_menu: true, sort: 1 }
  ];

  var S = { content: content, events: events, calendar: calendar, officers: officers, pages: pages };
  if (typeof module !== "undefined") { module.exports = S; return; }

  var pad = function (n) { return (n < 10 ? "0" : "") + n; }, now = new Date();
  var day = function (r) { var d = new Date(now.getFullYear(), now.getMonth() + r.m, r.d); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  events.forEach(function (r, i) { r.id = "e" + i; r.event_date = day(r); r.published = true; });
  calendar.forEach(function (r, i) { r.id = "c" + i; r.entry_date = day(r); });
  officers.forEach(function (r, i) { r.id = "o" + i; r.published = true; });
  pages.forEach(function (r, i) { r.id = "p" + i; r.published = true; });
  window.KC_SAMPLE = S;
})();
