# Lesandi

**Íslenska** | [English](README.en.md)

Hlustaðu á bókina um leið og þú lest hana. Lesandi opnar PDF-skjöl, EPUB-bækur og Obsidian-glósur, les textann upphátt með eðlilegri rödd og fylgir orðunum á síðunni. Allt keyrir á þinni eigin tölvu eða síma: enginn aðgangur, engin áskrift og bækurnar þínar fara aldrei neitt.

![Bókasafnið þitt](docs/library.webp)

Forritið er til á íslensku, norsku, finnsku, kínversku og ensku. Tungumálinu er breytt efst í **Stillingum**.

## Að byrja

Báðar skrárnar eru í [nýjustu útgáfunni](https://github.com/seraphofwind/Lesandi/releases/latest), ásamt SHA-256 gildum ef þú vilt staðfesta þær fyrst. Hvorri fylgir eitt létt raddlíkan, tíu enskar raddir sem virka á öllum tækjum, og þar má sækja allar raddirnar sem eru taldar upp hér fyrir neðan.

**Í tölvu:** Windows 10 eða 11, 64 bita

1. Sæktu **Lesandi-Setup-Small.exe** (um 156 MB) og keyrðu skrána. Windows gæti sýnt viðvörunina „Windows protected your PC“ af því að uppsetningarskráin er ekki undirrituð. Veldu þá **More info** og síðan **Run anyway**.
2. Opnaðu Lesandi, bættu við bók og veldu **Hlusta**.

**Í síma eða spjaldtölvu:** Android 11 eða nýrra, 64 bita ARM, sem á við um nær alla síma síðustu ára

1. Sæktu **Lesandi.apk** (um APKMB MB) í símann og opnaðu skrána. Android spyr einu sinni hvort vafrinn eða skráaforritið megi setja upp forrit. Leyfðu það og veldu síðan uppsetningu.
2. Opnaðu Lesandi, ýttu á **+** og veldu bók, eða deildu bók til Lesanda úr öðru forriti. Lesandi geymir sitt eigið eintak.

![Lesandi í síma](docs/phone.webp)

## Raddirnar

Raddirnar sem fylgja forritinu virka án nets. Þú getur bætt við fleiri röddum í forritinu. Þær koma beint frá þeim sem bjuggu þær til og þú sækir þær aðeins einu sinni.

| Raddir | Hljómur | Niðurhal í tölvu | Niðurhal í síma |
|---|---|---|---|
| Enska: 10 léttar raddir | Einfaldar og léttar | fylgja forritinu | fylgja forritinu |
| Íslenska, 8 raddir | Skýrar og léttar | 1,4 GB | 0,4 GB |
| Norska, 11 raddir | Skýrar og léttar | 1,1 GB | 0,1 GB |
| Finnska, 1 rödd | Skýr og létt | 1,0 GB | 0,1 GB |
| Kínverska, 8 raddir | Skýrar og léttar | 1,3 GB | 0,1 GB |
| Enska: Hraðar, 28 raddir | Skýrar og léttar | 1,3 GB | 0,1 GB |
| Mannlegastar: 25 enskar, 4 norskar, 4 finnskar, 4 kínverskar | Líkjast alvöru upplesara | um 7 GB, með NVIDIA- eða AMD-skjákorti með 10 GB minni eða meira | ekki í síma |

Í tölvu er um 1 GB af hverri tölu sjálf raddvélin. Hún er aðeins sótt einu sinni, svo næstu raddir eru miklu minni.

Stutt sýnishorn af hverri rödd fylgir forritinu. Ýttu á myndina af röddinni til að heyra hana áður en þú sækir nokkuð.

Studd AMD-kort: RX 6700 til 6950, 7700 til 7900 og 9060 til 9070, ef þau hafa 10 GB minni eða meira. Mannlegustu raddirnar hafa aðeins verið prófaðar á RX 7700 XT. Ef þær virka ekki á þínu korti máttu endilega láta vita undir „Issues“.

![Lestur](docs/reading.webp)

## Hvað forritið gerir

- **Fylgir röddinni.** Línan, setningin eða efnisgreinin sem verið er að lesa er lituð, í þeim lit sem þú velur. Smelltu á orð til að hlusta þaðan.
- **PDF sem venjulegur texti.** PDF-skjal opnast sem samfelldur texti sem þú getur stækkað, litað og gefið meira bil. Upprunalegu síðurnar eru einum takka frá. Skannaðar bækur er líka hægt að lesa.
- **Gert fyrir þægilegan lestur.** Letur á borð við OpenDyslexic, Lexend og Atkinson Hyperlegible, auk stillinga fyrir stærð, bil, breidd, þemu, lestrarstiku og dofnun. Stillingarnar eru um 90 talsins.
- **Bara lestur.** Feldu allt nema textann eða láttu síðuna skruna sjálfa.
- **Undirbúið fyrir fram.** Breyttu heilli bók í hljóð fyrst og hlustaðu svo án þess að nota skjákortið.
- **Geymdu það sem þú finnur.** Bókamerki, yfirstrikanir, glósur, leit og yfirlit yfir hlustunartíma.
- **Taktu það með þér.** Vistaðu PDF sem EPUB eða bók sem MP3.
- **Hlustaðu með slökkt á skjánum.** Í síma heldur lesturinn áfram í vasanum, með hnöppum á lásskjánum og í heyrnartólunum.

## Þín gögn eru þín

Lesandi fer aðeins á netið þegar þú biður það um að sækja raddir: frá Hugging Face, PyPI, PyTorch, GitHub og AMD. Bókasafnið, staðsetning þín í bókunum og hljóðið geymast í möppunni þar sem þú settir forritið upp. Í síma geymist allt inni í forritinu og hverfur því með því ef þú eyðir forritinu.

## Að smíða forritið

Með Python 3.12 og [Inno Setup 6](https://jrsoftware.org/isinfo.php) á Windows:

```
python build/build.py small
python build/build.py full
```

Skipanirnar búa til `dist/Lesandi-Setup-Small.exe` og `dist/Lesandi-Setup.exe` (1,1 GB) með sjö röddum á fimm tungumálum.

Fyrir símann þarf Python 3.14, Java-þróunarpakka (JDK) og Android SDK:

```
python android/build.py aarch64
```

Skipunin býr til `dist/Lesandi.apk`. Fyrsta smíðin býr til sinn eigin undirskriftarlykil.

## Leyfi

[AGPL-3.0](LICENSE). Lesandi byggir á verkum margra annarra: sjá [THIRD-PARTY.md](THIRD-PARTY.md).
