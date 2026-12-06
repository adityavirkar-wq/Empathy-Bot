"""Guided mindfulness exercises delivered step by step in small chunks."""

from dataclasses import dataclass
from typing import Dict, List, Optional


@dataclass(frozen=True)
class Exercise:
    """Definition of a chunked mindfulness exercise."""

    key: str
    title: str
    subtitle: str
    steps: List[str]
    closing: str


EXERCISES: Dict[str, Exercise] = {
    "box_breathing": Exercise(
        key="box_breathing",
        title="Box Breathing (4-4-4-4)",
        subtitle="Steady four-count breathing to help your body settle.",
        steps=[
            "Let's take one slow round together. Whenever you're ready, breathe in gently through your nose for 4 seconds… 1, 2, 3, 4.",
            "Now hold that breath softly—no tension in your shoulders—for 4 seconds… 1, 2, 3, 4.",
            "Breathe out slowly through your mouth for 4 seconds… 1, 2, 3, 4.",
            "Rest in the quiet empty space at the bottom for 4 seconds… 1, 2, 3, 4. How does your body feel after that first round?",
        ],
        closing="You took a real moment to slow down and care for your nervous system. Would you like another round, or just rest here for a bit?",
    ),
    "grounding_54321": Exercise(
        key="grounding_54321",
        title="5-4-3-2-1 Grounding",
        subtitle="Gentle sensory check-in to bring you back to the present.",
        steps=[
            "Let's start gently. Look around the room and name 5 things you can see right now—even small details like a shadow or a mug.",
            "Thank you for sharing those. Next, notice 4 things you can physically feel—maybe your feet on the floor, your shirt, or the chair supporting you.",
            "Now pause and listen for 3 sounds you can hear, near or far.",
            "Take a soft breath and notice 2 things you can smell (or two scents you enjoy), and 1 thing you can taste or appreciate right here.",
        ],
        closing="You anchored yourself right back into the present moment. How are things feeling right now compared to a minute ago?",
    ),
    "body_scan": Exercise(
        key="body_scan",
        title="Gentle Body Scan",
        subtitle="Noticing tension from head to toe without trying to force anything.",
        steps=[
            "Start right at the top of your head, forehead, and jaw. Without judging it, notice if your jaw is clenched or your brow is tight, and let it soften just a little.",
            "Move down to your neck and shoulders. Let your shoulders drop an inch away from your ears as you exhale.",
            "Bring your attention to your chest and stomach. Just notice the gentle rise and fall of your breath.",
            "Finally, feel your hands, legs, and feet resting against whatever is holding you. Notice that you're supported right here.",
        ],
        closing="Checking in with your body like that takes care and patience. Is there anywhere that feels even a little bit lighter?",
    ),
    "gratitude_reflection": Exercise(
        key="gratitude_reflection",
        title="Gratitude Reflection",
        subtitle="Noticing one small, honest thing that brought warmth—no forced positivity.",
        steps=[
            "No pressure to feel cheerful—we're just looking for something small and real. What is one tiny comfort from today, like a warm drink, a quiet minute, or a soft blanket?",
            "What about one small thing your body or mind helped you get through recently, even if it felt messy?",
            "Is there a person, place, or memory—big or small—that makes you feel even slightly less alone when you think of it?",
        ],
        closing="Even on heavy days, noticing small honest anchors like that shows quiet resilience. How did it feel to pause on those?",
    ),
    "calming_visualization": Exercise(
        key="calming_visualization",
        title="Calming Visualization",
        subtitle="Picturing a peaceful, safe space one detail at a time.",
        steps=[
            "If it feels comfortable, soften your gaze or close your eyes, and picture a quiet place where you feel completely safe—real or imagined.",
            "Notice what the light and temperature feel like there. Maybe warm morning sun, cool evening air, or gentle shade.",
            "Listen to the quiet sounds in that space—maybe soft rain, distant waves, leaves moving, or peaceful stillness.",
            "Imagine setting down whatever heavy bag you've been carrying right at the entrance of this place, even just for the next minute.",
        ],
        closing="You can revisit that quiet space whenever you need a breather. How do you feel coming back from it?",
    ),
}


def list_exercises() -> List[Dict[str, str]]:
    """Return metadata for all available mindfulness exercises."""
    return [
        {"key": ex.key, "title": ex.title, "subtitle": ex.subtitle, "total_steps": str(len(ex.steps))}
        for ex in EXERCISES.values()
    ]


def get_exercise(key: str) -> Optional[Exercise]:
    """Fetch an exercise by key."""
    return EXERCISES.get(key)
