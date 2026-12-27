/* The forms in the editor. To add a field, add a line here and use the same name in pages.js.
   Types: text, long (paragraphs), lines (one item per line), date, time, choice, check, image (one picture), photos (many, with captions), rows (repeating group). */
(function () {
  var two = [{ n: "title", label: "Title", max: 80, need: true }, { n: "text", label: "Text", type: "long", max: 400, rows: 2 }];
  var kinds = function (o) { return Object.keys(o).map(function (k) { return [k, o[k]]; }); };
  var show = { n: "published", label: "Show on the website", type: "check", start: true, help: "Turn this off to keep it as a draft that only editors can see." };
  var heading = [{ n: "title", label: "Page title", max: 60, need: true }, { n: "intro", label: "Short intro", type: "long", max: 300, rows: 2 }];

  KC.forms = {
    cover: { title: "Cover", see: "index.html", fields: [
      { n: "title", label: "Big letters on the cover", max: 24, need: true, help: "Each word goes on its own line. Short words look best." },
      { n: "welcome_title", label: "Welcome title", max: 60 },
      { n: "welcome", label: "Welcome message", type: "long", max: 400 },
      { n: "button", label: "Button text", max: 30, need: true },
      { n: "photos", label: "Cover photos", type: "photos", max: 3 },
      { n: "focus_title", label: "Title of the section under the cover", max: 60 },
      { n: "focus", label: "What the club is about", type: "rows", max: 3, item: "part", fields: two }] },
    about: { title: "About page", see: "about.html", fields: [
      { n: "title", label: "Page title", max: 60, need: true },
      { n: "intro_title", label: "Intro title", max: 60 }, { n: "intro", label: "What Key Club is", type: "long", max: 2500, rows: 6, help: "Leave an empty line to start a new paragraph." },
      { n: "photo", label: "Photo next to the intro", type: "photos", max: 1 },
      { n: "mission_title", label: "Mission title", max: 60 }, { n: "mission", label: "Mission", type: "long", max: 300, rows: 2 },
      { n: "values_title", label: "Values title", max: 60 }, { n: "values", label: "Values", type: "rows", max: 8, item: "value", fields: two },
      { n: "promotes_title", label: "Growth section title", max: 60 }, { n: "promotes", label: "How Key Club promotes leadership, service and community", type: "rows", max: 6, item: "part", fields: two },
      { n: "volunteer_title", label: "Volunteering title", max: 60 }, { n: "volunteer", label: "Why volunteering matters", type: "long", max: 1500 },
      { n: "expect_title", label: "Expectations title", max: 60 }, { n: "expect", label: "What members can expect", type: "lines", max: 1500, help: "One item per line." },
      { n: "join_title", label: "Get involved title", max: 60 }, { n: "join", label: "Steps to get involved", type: "rows", max: 8, item: "step", fields: two }] },
    what_we_do: { title: "What We Do", see: "about.html#what-we-do", fields: [
      { n: "title", label: "Section title", max: 60, need: true }, { n: "intro", label: "Short intro", type: "long", max: 300, rows: 2 },
      { n: "items", label: "Kinds of projects", type: "rows", max: 16, item: "project type", fields: two.concat([{ n: "image", label: "Picture", type: "image" }]) }] },
    pledge: { title: "Pledge", see: "about.html#pledge", note: "This is the official wording from Key Club International. Change it only if the organization changes it.", fields: [
      { n: "title", label: "Title", max: 60, need: true }, { n: "lines", label: "The pledge", type: "lines", max: 900, rows: 7, need: true, help: "Each line here is one line on the page." }, { n: "note", label: "Small note under the pledge", max: 120 }] },
    chapter: { title: "Chapter info", see: "about.html#chapter", note: "Anything you leave empty is hidden on the website.", fields: [
      { n: "title", label: "Section title", max: 60, need: true }, { n: "name", label: "Chapter name", max: 100 }, { n: "meetings", label: "Meeting schedule", max: 160, help: "For example: every other Tuesday, 3 PM to 4 PM" }, { n: "room", label: "Room", max: 80 },
      { n: "advisor", label: "Faculty advisor", max: 120 }, { n: "kiwanis", label: "Sponsoring Kiwanis club", max: 120 }, { n: "membership", label: "Membership information", type: "long", max: 600 },
      { n: "email", label: "Club email", type: "email", max: 120, help: "Everyone can see this. Use a club address, not a personal one." }, { n: "instagram", label: "Instagram name", max: 60 }] },
    settings: { title: "Website settings", see: "index.html", fields: [
      { n: "school", label: "School name", max: 80, need: true }, { n: "year", label: "School year on the cover", max: 20 }, { n: "footer", label: "Text at the bottom of every page", max: 160 },
      { n: "sample_note", label: "Show the “sample content” notice at the top", type: "check", help: "Turn this off once your own content is in." }] },
    events_page: { title: "Page title and intro", fields: heading }, calendar_page: { title: "Page title and intro", fields: heading }, officers_page: { title: "Page title and intro", fields: heading }
  };

  KC.lists = {
    events: { table: "events", title: "Events", one: "memory", add: "Add a memory", see: "events.html", heading: "events_page", order: [["event_date", false], ["created_at", false]], fields: [
      { n: "title", label: "Event title", max: 120, need: true }, { n: "event_date", label: "Date", type: "date", need: true }, { n: "category", label: "Category", type: "choice", of: kinds(KC.eventKinds) }, { n: "location", label: "Place", max: 160 },
      { n: "photos", label: "Photos", type: "photos", max: 40, help: "The first three show on the page. Visitors can open the rest." },
      { n: "description", label: "What happened", type: "long", max: 4000, rows: 5, help: "Leave an empty line to start a new paragraph." }, { n: "purpose", label: "Why we did it", type: "long", max: 1000 }, { n: "impact", label: "What changed", type: "long", max: 1000, help: "Use real numbers if you have them: hours, items, people helped." }, show] },
    calendar: { table: "calendar_entries", title: "Calendar", one: "date", add: "Add to the calendar", see: "calendar.html", heading: "calendar_page", order: [["entry_date", false], ["start_time", true]], fields: [
      { n: "title", label: "What is it?", max: 120, need: true }, { n: "category", label: "Type", type: "choice", of: kinds(KC.calKinds) }, { n: "entry_date", label: "Date", type: "date", need: true },
      { n: "start_time", label: "Starts", type: "time", help: "Leave empty for an all-day item." }, { n: "end_time", label: "Ends", type: "time" }, { n: "location", label: "Place", max: 160 }, { n: "description", label: "Details", type: "long", max: 2000 }] },
    officers: { table: "officers", title: "Officers", one: "officer", add: "Add an officer", see: "officers.html", heading: "officers_page", order: [["sort", true], ["created_at", true]], sorts: true, fields: [
      { n: "name", label: "Name", max: 80, need: true }, { n: "position", label: "Position", max: 80, need: true, help: "For example: President, Webmaster, Junior Class Director" }, { n: "photo", label: "Photo", type: "image" }, { n: "bio", label: "Short biography", type: "long", max: 1200 }, { n: "fun_fact", label: "Fun fact", max: 300 }, show] },
    pages: { table: "pages", title: "Extra pages", one: "page", add: "Add a page", see: "page.html", order: [["sort", true], ["created_at", true]], sorts: true, fields: [
      { n: "title", label: "Page title", max: 80, need: true }, { n: "subtitle", label: "Line under the title", max: 200 }, { n: "body", label: "Text", type: "long", max: 12000, rows: 9, help: "Leave an empty line to start a new paragraph." }, { n: "photos", label: "Photos", type: "photos", max: 60 },
      { n: "in_menu", label: "Link to it from the menu at the top", type: "check", start: true }, show] }
  };
})();
