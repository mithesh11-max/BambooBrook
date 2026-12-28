Bamboo Brook
============

Unzip, then open index.html in a browser while online. To publish it, upload everything in this folder.

What happens as you scroll
  Your logo (bamboo, brook and name) fades in on deep green. As you start scrolling it flies to the
  top left, while a tied bundle of green bamboo appears. The bundle unties and becomes, one after
  another: a chair, a table, a shelf, a sofa, a bed, a gazebo at sunset and a cottage whose lamps come on.
  Then: why bamboo (with your film), products and services, your work photos, furniture and products,
  the brochure ranges, recognition and contact.
  The cane at the side fills green as you go and puts out a leaf at each part, full at "Join the movement".
  Your bamboo grove video runs behind "Have an idea on your mind?".
  Scrolling back up reverses the film.

The logo and the map
  * The logo is assets/img/logo.svg: your mark, with the name set in the site's title typeface. The end of
    the brook was cut off in the picture you sent, so it is drawn on to a point; check it against your file.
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
  * Facebook: no Facebook page is linked on bamboobrook.com, so its icon says "Coming soon". In index.html,
    search for "social off" and replace that span with a link to your page.
  * "3+1+1+1" sofa set number 3 repeats the sizes of the "2+1+1+1" set on the old site, and the tall rack
    repeats the short rack's size. Those two sizes are left out here.
  * The film "Bamboo Walks With Us" plays inside the page from a web address (your host, or a local
    server). If index.html is opened straight from a folder, it opens on YouTube instead.
  * The brochure also gives +91 97405 83142 and bambooscare@gmail.com; only the website's own number and
    email are used.
  * The WhatsApp button opens +91 9080 654 525. Check that this number is on WhatsApp.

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

Type: Libre Caslon and Libre Franklin (SIL Open Font Licence). Smooth scrolling: Lenis (MIT).
Social marks: Simple Icons (CC0). Licences are in assets/licenses.
