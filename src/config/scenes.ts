import type { SceneConfig } from './types';

/**
 * All scene content lives here. To add a scene, drop an image into
 * public/scenes/ and add one object to this list – no other code changes.
 *
 * Coordinates are percentages of the image (x = from the left, y = from the
 * top), so they stay accurate at every screen size. See README → "Adding a
 * new scene" for a quick way to measure them.
 *
 * Each scene's challenge is a list of 3–4 questions, asked one after another
 * in Cataract View. A question is either "tap" (tap an object in the picture)
 * or "choice" (pick the right answer from buttons).
 */
export const scenes: SceneConfig[] = [
  {
    id: 'living-room',
    blurb: 'A cosy evening at home through cloudy eyes. Find the remote, the cushion, a red book and your mug.',
    title: 'Living Room',
    icon: '🛋️',
    image: 'scenes/living-room.svg',
    alt: 'A living room with a window, a glowing floor lamp, a sofa with a yellow cushion, a bookshelf, a vase of flowers, a TV and a coffee table with a mug, a magazine and a TV remote.',
    glareSources: [
      { x: 29.4, y: 26.8, radius: 14 },
      { x: 15, y: 30, radius: 18, intensity: 0.7 },
      { x: 89.7, y: 27.5, radius: 10, intensity: 0.6 },
    ],
    questions: [
      {
        type: 'tap',
        prompt: 'Find the TV remote!',
        timeLimit: 10,
        target: { x: 65, y: 78, radius: 3.8 },
      },
      {
        type: 'tap',
        prompt: 'Tap the yellow cushion on the sofa!',
        timeLimit: 10,
        target: { x: 46.1, y: 56.5, radius: 3.5 },
      },
      {
        type: 'tap',
        prompt: 'Tap the red book on the shelf!',
        timeLimit: 10,
        target: { x: 45.6, y: 25.7, radius: 1.6 },
      },
      {
        type: 'tap',
        prompt: 'Find the mug on the coffee table!',
        timeLimit: 10,
        target: { x: 47.6, y: 75.8, radius: 2.6 },
      },
    ],
  },
  {
    id: 'kitchen',
    blurb: 'Breakfast through cloudy eyes. Spot the lit burner, find the knife, read a spice jar and pick out the lemon.',
    title: 'Kitchen',
    icon: '🍳',
    image: 'scenes/kitchen.svg',
    alt: 'A kitchen with a window above the sink, a cooktop with four burners (one lit with a blue flame), a cutting board with a knife and sliced vegetables, a shelf of labelled spice jars and a basket of colourful vegetables including a lemon.',
    glareSources: [
      { x: 28.75, y: 53, radius: 6 },
      { x: 50, y: 22, radius: 16, intensity: 0.7 },
      { x: 78, y: 14.6, radius: 9 },
    ],
    questions: [
      {
        type: 'tap',
        prompt: 'Tap the burner that is switched ON!',
        timeLimit: 10,
        target: { x: 28.75, y: 53.6, radius: 2.6 },
      },
      {
        type: 'tap',
        prompt: 'Find the knife on the cutting board!',
        timeLimit: 10,
        target: { x: 49.4, y: 51.3, radius: 3.4 },
      },
      {
        type: 'choice',
        prompt: 'Read the label on the red spice jar. What does it say?',
        timeLimit: 15,
        options: [
          { id: 'a', label: 'Cumin' },
          { id: 'b', label: 'Chilli' },
          { id: 'c', label: 'Pepper' },
          { id: 'd', label: 'Salt' },
        ],
        correctOptionId: 'b',
      },
      {
        type: 'tap',
        prompt: 'Find the lemon in the vegetable basket!',
        timeLimit: 10,
        target: { x: 90, y: 47.4, radius: 2.2 },
      },
    ],
  },
  {
    id: 'outdoor-street',
    blurb: 'A walk down a busy street. Spot the crossing sign, the steps, a small sign and a friend in green.',
    title: 'Outdoor Street',
    icon: '🚦',
    image: 'scenes/outdoor-street.svg',
    alt: 'A street in late afternoon sun with buildings, steps leading down to the pavement, a zebra crossing, a red car with its headlights on, two people standing on the pavement (one in an orange top, one in a green top), and three road signs: a round no-parking sign, a blue pedestrian crossing sign and a blue parking sign marked P.',
    glareSources: [
      { x: 83.75, y: 17, radius: 18 },
      { x: 37.5, y: 79, radius: 9 },
    ],
    questions: [
      {
        type: 'tap',
        prompt: 'Spot the pedestrian crossing sign!',
        timeLimit: 10,
        target: { x: 66.3, y: 30.5, radius: 4 },
      },
      {
        type: 'tap',
        prompt: 'Tap the steps outside the building!',
        timeLimit: 10,
        target: { x: 16.25, y: 59.5, radius: 6 },
      },
      {
        type: 'choice',
        prompt: 'Which letter is on the blue square sign on the right?',
        timeLimit: 15,
        options: [
          { id: 'a', label: 'B' },
          { id: 'b', label: 'R' },
          { id: 'c', label: 'P' },
          { id: 'd', label: 'H' },
        ],
        correctOptionId: 'c',
      },
      {
        type: 'tap',
        prompt: 'Tap the person wearing a green top!',
        timeLimit: 10,
        target: { x: 80.7, y: 53, radius: 2.6 },
      },
    ],
  },
  {
    id: 'mobile-reading',
    blurb: 'Reading up close. Check a message, an appointment day and a medicine box, then find your glasses.',
    title: 'Mobile / Reading',
    icon: '📱',
    image: 'scenes/mobile-reading.svg',
    alt: 'A table with a mobile phone showing a text message from an eye care centre, a newspaper, a box of tablets with dosage instructions, reading glasses and a cup of tea.',
    glareSources: [{ x: 35, y: 50, radius: 20, intensity: 0.8 }],
    questions: [
      {
        type: 'choice',
        prompt: 'Read the message on the phone. What time is the appointment?',
        timeLimit: 15,
        options: [
          { id: 'a', label: '10:00 AM' },
          { id: 'b', label: '10:30 AM' },
          { id: 'c', label: '1:30 PM' },
          { id: 'd', label: '11:30 AM' },
        ],
        correctOptionId: 'b',
      },
      {
        type: 'choice',
        prompt: 'Which day is the appointment on?',
        timeLimit: 15,
        options: [
          { id: 'a', label: 'Tuesday' },
          { id: 'b', label: 'Saturday' },
          { id: 'c', label: 'Thursday' },
          { id: 'd', label: 'Sunday' },
        ],
        correctOptionId: 'c',
      },
      {
        type: 'choice',
        prompt: 'Read the medicine box. How should the tablets be taken?',
        timeLimit: 15,
        options: [
          { id: 'a', label: '1 tablet once a day' },
          { id: 'b', label: '1 tablet twice a day' },
          { id: 'c', label: '2 tablets twice a day' },
          { id: 'd', label: '4 tablets a day' },
        ],
        correctOptionId: 'b',
      },
      {
        type: 'tap',
        prompt: 'Find the reading glasses!',
        timeLimit: 10,
        target: { x: 87.2, y: 70, radius: 6 },
      },
    ],
  },
];
