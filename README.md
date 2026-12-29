<p align="center"><img src="public/mascot.svg" width="226" alt=""></p>

# Imposter Pictionary

**[Spill på mobilen](https://imposter-pictionary.fly.dev/)** · 3–8 spillere · én mobil, ett ark og en blyant

Alle kjenner motivet, unntatt én. Klarer dere å finne imposteren uten å røpe hva dere tegner?

## Slik spiller dere

1. Trykk **Spill**, velg antall spillere og trykk **Start**.
2. Send mobilen rundt. Husk nummeret ditt og trykk på kortet når ingen andre ser. Du har fem sekunder. Imposteren får bare et hint.
3. Spillet velger hvem som begynner. Tegn én strek hver på samme ark. Etter to runder peker alle samtidig på den de tror er imposter.
4. Trykk **Avslør imposter**. Hvis gruppen pekte feil, vinner imposteren. Ellers får imposteren gjette ordet én gang.
5. Trykk **Avslør løsning**. Gjetter imposteren riktig, vinner imposteren. Ellers vinner resten av gruppen.

## På mobilen

Åpne spillet på nett første gang. Når nettleseren har lagret spillet, kan dere spille uten dekning. Trykk **Hvordan gjøre spillet om til en app** i hovedmenyen for å se hvordan du legger spillet på hjemskjermen på iPhone og Android.

Kortet skjules når du bytter app. Så noen feil kort, trykk på pauseknappen og velg **Del ut nytt ord**.

Listen over brukte ord og antall spillere lagres lokalt i nettleseren. Mens dere tegner, lagres også runden i inntil én time, så den overlever at mobilen laster siden på nytt. Den lagres aldri mens kortene deles ut. Ingen konto, analyse eller sporing.

## Lokal utvikling

Bruk Node.js 22.18 eller nyere i 22-serien og npm.

```sh
npm ci
npm run dev
```

Produksjonsbygget lager en versjonert tjenestearbeider for frakoblet bruk. Test det på [localhost:8080](http://localhost:8080) med Hono.

```sh
npm test
npm run build
npm start
```

- React, TypeScript og Vite brukes i klienten. Hono serverer filene og svarer på `/health`.
- [Ordlisten](src/words.json) inneholder 624 motiver gruppert etter 57 hint. Testene sjekker blant annet duplikater, overlapp mellom ord og hint, rollefordeling og at hele ordlisten brukes før den starter på nytt.
- [Spillreglene i koden](src/game.ts) styrer kortrekkefølgen og tidsgrensen.
- Ingen database eller eksterne ressurser trengs for å spille.

## Slik velges ordene

Den som tegner, ser bare ordet, aldri hintet. Gruppa har én blyant og få streker. Derfor skal hvert ord

- kunne forstås av en åtteåring uten hintet
- bety bare én ting og gi alle det samme bildet i hodet
- kunne tegnes uten farger, og være en hel ting framfor en del av noe
- ha nok detaljer til at flere spillere kan tegne hver sin del
- skille seg tydelig fra de andre ordene, så siste gjett ikke ender i diskusjon

Hintet skal gi imposteren noe å tegne uten å røpe ordet.

## Publisering

Hver push til `main` [publiseres automatisk](.github/workflows/deploy.yml). Testene kjøres i Docker-bygget, så en feil stopper publiseringen. GitHub bruker hemmeligheten `FLY_API_TOKEN`, en nøkkel som bare gjelder denne appen. For å publisere manuelt, kjør `fly deploy --ha=false` med en Fly CLI som er logget inn på eierkontoen. [Fly-konfigurasjonen](fly.toml) bruker én liten maskin i Stockholm med automatisk stopp og oppstart. Fly.io kan ta betalt for ressursbruk.

Skrifter og ikoner leveres lokalt. Se [lisensene for tredjepartsressurser](public/licenses.txt).
