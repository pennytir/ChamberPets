// Copyright (c) 2026 Penelope Rose. MIT License.

const GROUPS = {
  health: [
    "Drink a glass of water to stay hydrated.",
    "Follow the 20-20-20 rule by looking 20 feet away for 20 seconds.",
    "Check your posture and sit up straight.",
    "Unclench your jaw and drop your shoulders.",
    "Stand up and stretch for two minutes.",
    "Take a short walk away from your desk.",
    "Eat a healthy snack or a full meal.",
    "Take your daily vitamins or medications.",
    "Blink intentionally a few times to relieve dry eyes.",
    "Adjust your screen brightness to match the room lighting.",
  ],
  productivity: [
    "Start a Pomodoro focus block (e.g., 25 minutes of deep work).",
    "Take a scheduled 5-minute break after a focus session.",
    "Check your top three priorities for the day.",
    "Close unused browser tabs to reduce mental clutter.",
    "Silence phone notifications during deep work.",
    "Save your current document or push your latest code changes.",
    "Wrap up your current task before a scheduled meeting.",
    "Review your calendar for upcoming appointments.",
    "Clear out your email inbox for 10 minutes.",
    "Log your completed tasks at the end of the workday.",
  ],
  mindfulness: [
    "Take three slow, deep breaths to reset your nervous system.",
    "Step outside for a few minutes of fresh air and sunlight.",
    "Celebrate a small win you accomplished today.",
    "Let go of perfectionism on a difficult task.",
    "Check in with your mood and ask yourself what you need right now.",
    "Put on calming music or ambient background noise.",
    "Write down a nagging thought so you can stop worrying about it.",
    "Give yourself permission to rest without feeling guilty.",
    "Step away from social media or news feeds for an hour.",
    "Acknowledge your effort, even if the day feels slow.",
  ],
  hygiene: [
    "Wipe down your keyboard, mouse, and monitor.",
    "Plug in your laptop or wireless accessories before the battery dies.",
    "Back up important files to cloud storage or an external drive.",
    "Clear your desktop by sorting loose screenshots and downloads.",
    "Restart your computer to install pending updates.",
    "Check your posture relative to your webcam before a video call.",
    "Mute your microphone when joining a large meeting.",
    "Organize your bookmarks or reading list.",
    "Empty your computer's trash or recycle bin.",
    "Turn on Night Light / blue light filter in the evening.",
  ],
  social: [
    "Text a friend or family member just to say hello.",
    "Check upcoming birthdays or special anniversaries.",
    "Water your houseplants around your workspace.",
    "Feed or walk your real-life pet if you have one.",
    "Tidy up your desk by putting away mugs, dishes, and trash.",
    "Pay an upcoming bill or review your weekly budget.",
    "Prep tomorrow's to-do list before logging off.",
    "Log off for the night to protect your work-life balance.",
    "Start winding down an hour before your target bedtime.",
    "Pet or interact with your desktop companion for a quick mood boost.",
  ],
};

export const REMINDER_CATEGORIES = Object.keys(GROUPS);

export const REMINDERS = Object.entries(GROUPS).flatMap(([category, texts]) => (
  texts.map((text, index) => ({ id: `${category}-${index + 1}`, category, text }))
));

const KEYWORDS = {
  health: ["water", "stretch", "posture", "eyes", "blink", "walk", "snack", "vitamin", "medication", "jaw", "brightness", "hydrate", "stand up"],
  productivity: ["pomodoro", "focus block", "deep work", "priorities", "browser tabs", "silence phone", "save my", "push my", "calendar", "inbox", "meeting prep"],
  mindfulness: ["breath", "breathe", "mood", "fresh air", "sunlight", "small win", "perfection", "calming music", "worrying", "rest without", "social media", "news feed"],
  hygiene: ["keyboard", "wipe down", "plug in", "battery", "back up", "backup", "screenshots", "restart", "updates", "webcam", "mute", "bookmarks", "trash", "night light", "blue light"],
  social: ["friend", "family", "birthday", "anniversary", "houseplants", "tidy", "bill", "budget", "tomorrow", "log off", "bedtime", "winding down", "real-life pet"],
};

export const reminderContext = (text) => {
  const lower = String(text).toLowerCase();
  const matched = REMINDER_CATEGORIES
    .filter((category) => KEYWORDS[category].some((word) => lower.includes(word)))
    .map((category) => `${category}: ${GROUPS[category].join(" ")}`);
  return matched.join("\n").slice(0, 2000);
};
