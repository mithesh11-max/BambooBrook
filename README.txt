Bamboo Brook
============

Unzip, then open index.html in a browser while online. To publish it, upload everything in this folder.

What happens as you scroll
  Your logo (bamboo, brook and name) fades in on deep green. As you start scrolling it flies to the
  top left, while a tied bundle of green bamboo appears. The bundle unties and becomes, one after
  another: a chair, a table, a shelf, a sofa, a bed, a gazebo at sunset and a cottage whose lamps come on.
  Then: why bamboo (with your film), products and services, your work photos, furniture and products,
  the brochure ranges, recognition and contact.
  The cane at the side fills green as you go and puts out a leaf at each part, full at "Growing Beyond Boundaries".
  The menu button and your social links sit beside the logo at the top left; the button turns into a close
  button. On phones the social links appear beside it when the menu is open. Once the logo has arrived there, the whole
  row sits in a dark box and stays in place for the rest of the page, whichever way you scroll.
  Under "What we do", each name shows one of your photos through a row of bamboo canes. To change a photo,
  search index.html for data-shot.
  Your bamboo grove video runs behind "Have an idea in mind?".
  On phones and tablets, up and down buttons sit at the bottom right while the film is on screen. A tap
  carries it to the next piece and rests there; held down, it goes on from piece to piece, waiting on each
  as long as its words take to read. Touching anywhere else stops it. To change the speed, edit PACE (the
  movement) or WORD (the reading time) in assets/js/main.js.
  Scrolling back up reverses the film.

The NexaBold line
  * "Crafted from eco-friendly steel" is set to NexaBold in orange. NexaBold is paid (Fontfabric), so it
    is not in this zip: send your licensed file to whoever builds the site, or follow the note in
    assets/fonts. Until then Montserrat Bold stands in. Visitors with Nexa Bold installed see the real one.

The logo and the map
  * The logo is assets/img/logo.svg, traced from the picture you sent. That picture was cut off on the right,
    so the last "o" is rebuilt from the one before it and the two ends of the brook are drawn on to a point.
    If you have the original logo file (SVG, AI or a large PNG), use it in place of this one.
  * The map shows the Bangalore office only, on your Google listing "BambooBrook Crafts Pvt Ltd". It needs a
    connection, and stays still until clicked so that scrolling the page does not get caught in it.

Where the words come from
  Your own pages on bamboobrook.com (home, About, Services, Gallery "More Details"), your brochure, the
  certificates shown on the site, and the lines you sent. To change any of it, edit index.html.
  The brochure pictures (assets/img/brochure) are cut from your brochure and gallery.

The grove video (assets/video)
  * Made from the clip you sent: the sound is removed and it is shrunk from 42 MB to about 2 MB on a computer
    and 1.4 MB on a phone. The clip did not end where it began, so the last 3 seconds sweep into the first.
    The loop is 11 seconds long.
  * It is fetched only when that part of the page is near, pauses out of view, and stays a still picture for
    visitors who ask for less motion or to save data. Please make sure you have the right to use the clip.

Please check before going live
  * Facebook: no Facebook page is linked on bamboobrook.com, so its icon is dimmed and says "coming soon" when
    pointed at or tapped. In index.html,
    search for "social off" and replace that span with a link to your page.
  * Furniture and building pieces are marked "Custom size". Lamps, wall hangers, the coat hanger, the tray
    and the flower pot have no size line. Check that every "Custom size" is something you do make to order.
  * The film "Bamboo Walks With Us" plays inside the page from a web address (your host, or a local
    server). If index.html is opened straight from a folder, it opens on YouTube instead.
  * The brochure also gives +91 97405 83142 and bambooscare@gmail.com; only the website's own number and
    email are used.
  * The WhatsApp icon at the top left opens +91 9080 654 525. Check that this number is on WhatsApp.

Good to know
  * Your work and product photos and the brochure PDF load from bamboobrook.com; they are not in this zip.
    Keep the "images" folder and Brochure.pdf on the server when this goes live. The logo is in assets/img.
  * The film files are about 62 MB in all, and a visitor downloads only one of the four videos: about
    21 MB on a computer and 14 MB on a phone, or 10 MB and 9 MB for the smaller film.
    It arrives in pieces, the part being looked at first. Let your host cache assets/film for a long time.
  * The bamboo shapes are 3D illustrations in golden (#d6b450) and orange (#e07038), not photos of
    products. Your real work is in "Our work".
  * No shop, cart or price list.
  * Colours: one quiet olive family (#151A16, #222A23, #55604F, #A9AE9F, #E7E7DF) with brass #C8AA62.
  * Visitors who ask their device for less motion, or to save data, get a still version of the page.

Slower laptops, tablets and phones
  * A device with little memory or few processor threads gets the smaller film (1280 x 720 or 720 x 1280),
    without the drifting motes and with the browser's own scrolling. It also uses a video level that older
    decoders accept.
  * Any device that starts to lag while scrolling is moved to the smaller film on the spot.
  * To try either yourself, add ?film=light or ?film=full to the page's address.

How the film is made
  Rendered ahead of time, frame by frame (789 pictures, 1920 x 1080 for wide screens and 900 x 1600
  for upright phones) with procedural noise, normal maps, roughness maps, ambient occlusion, HDR surroundings,
  soft shadows, subsurface scattering, particles, volumetric light and a colour grade. No motion blur.
  Stored as video (assets/film/video) and unpacked by the browser's own decoder as you scroll. A browser
  without that decoder shows still pictures instead. It does not need WebGL.

Type: Libre Caslon, Libre Franklin and Montserrat (SIL Open Font Licence). NexaBold: see assets/fonts. Smooth scrolling: Lenis (MIT).
Social marks: Simple Icons (CC0). Licences are in assets/licenses.
