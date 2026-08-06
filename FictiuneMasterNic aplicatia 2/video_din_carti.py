import os
import sys
import json
import requests
import numpy as np
import anthropic
from PIL import Image
from gtts import gTTS
from moviepy import AudioFileClip, ImageClip, concatenate_videoclips
from dotenv import load_dotenv

# Fix encoding pentru Windows (caractere romanesti)
sys.stdout.reconfigure(encoding="utf-8")
sys.stderr.reconfigure(encoding="utf-8")

load_dotenv()

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY")
FOLDER = os.path.dirname(os.path.abspath(__file__))


def sumarizeaza_si_genereaza_prompturi(text: str) -> dict:
    """Claude sumarizeaza textul si genereaza prompturi pentru imagini."""
    client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)

    mesaj = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=600,
        messages=[
            {
                "role": "user",
                "content": (
                    "Ai urmatorul text dintr-o carte:\n\n"
                    f"{text}\n\n"
                    "Fa doua lucruri si returneaza DOAR un JSON valid, fara alt text:\n"
                    "1. Scrie un rezumat in romana de maxim 60 de cuvinte, atragator, pentru naratie video.\n"
                    "2. Genereaza 3 prompturi in engleza pentru imagini AI care sa ilustreze vizual acest text. "
                    "Prompturile trebuie sa fie descriptive, cinematografice, fara text in imagine.\n\n"
                    "Format JSON:\n"
                    '{"rezumat": "...", "imagini": ["prompt1", "prompt2", "prompt3"]}'
                ),
            }
        ],
    )

    continut = mesaj.content[0].text.strip()
    # Curata markdown daca exista
    if continut.startswith("```"):
        continut = continut.split("```")[1]
        if continut.startswith("json"):
            continut = continut[4:]
    return json.loads(continut.strip())


def descarca_imagine(prompt: str, fisier: str):
    """Descarca o imagine generata de AI de la Pollinations.ai."""
    print(f"  Generez imagine: {prompt[:50]}...")
    url = f"https://image.pollinations.ai/prompt/{requests.utils.quote(prompt)}?width=1280&height=720&nologo=true&seed={hash(prompt) % 9999}"
    raspuns = requests.get(url, timeout=60)
    with open(fisier, "wb") as f:
        f.write(raspuns.content)


def genereaza_audio(text: str, fisier_audio: str):
    """Converteste textul in voce."""
    tts = gTTS(text=text, lang="ro", slow=False)
    tts.save(fisier_audio)


def genereaza_video(imagini: list, fisier_audio: str, fisier_output: str):
    """Asambleaza video-ul din imagini + audio."""
    audio = AudioFileClip(fisier_audio)
    durata_totala = min(audio.duration, 30)
    durata_per_imagine = durata_totala / len(imagini)

    clipuri = []
    for img_path in imagini:
        img_array = np.array(Image.open(img_path).convert("RGB").resize((1280, 720)))
        clip = ImageClip(img_array, duration=durata_per_imagine)
        clipuri.append(clip)

    video = concatenate_videoclips(clipuri, method="compose")
    video = video.with_audio(audio.with_duration(durata_totala))

    video.write_videofile(
        fisier_output,
        fps=24,
        codec="libx264",
        audio_codec="aac",
        logger=None,
    )


def main():
    print("=== Video din Carti ===\n")

    fisier_text = os.path.join(FOLDER, "text.txt")
    if not os.path.exists(fisier_text):
        print(f"EROARE: Nu am gasit fisierul 'text.txt'.")
        print(f"Creeaza un fisier numit 'text.txt' in acelasi folder, lipeste textul si ruleaza din nou.")
        return

    with open(fisier_text, "r", encoding="utf-8") as f:
        text_original = f.read().strip()

    if not text_original:
        print("Fisierul 'text.txt' este gol.")
        return

    print(f"Text citit ({len(text_original)} caractere).")

    print("\n1. Sumarizez textul si generez scenele vizuale cu Claude...")
    rezultat = sumarizeaza_si_genereaza_prompturi(text_original)
    rezumat = rezultat["rezumat"]
    prompturi_imagini = rezultat["imagini"]

    print(f"\nRezumat:\n{rezumat}\n")

    print("2. Generez audio...")
    fisier_audio = os.path.join(FOLDER, "audio.mp3")
    genereaza_audio(rezumat, fisier_audio)

    print("\n3. Generez imaginile ilustrative (poate dura ~30 secunde)...")
    fisiere_imagini = []
    for i, prompt in enumerate(prompturi_imagini):
        fisier_img = os.path.join(FOLDER, f"imagine_{i}.jpg")
        descarca_imagine(prompt, fisier_img)
        fisiere_imagini.append(fisier_img)
        print(f"  Imaginea {i+1}/3 gata.")

    print("\n4. Asambleze video-ul final...")
    fisier_video = os.path.join(FOLDER, "video_final.mp4")
    genereaza_video(fisiere_imagini, fisier_audio, fisier_video)

    print(f"\nGata! Video salvat in:\n{fisier_video}")

    # Deschide video-ul automat
    os.startfile(fisier_video)


if __name__ == "__main__":
    main()
