// Le domande di Covo Quiz. Scritte per il gioco, tranne quelle segnate con «o»: traducono e adattano domande di Open Trivia Database (opentdb.com),
// licenza Creative Commons BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/deed.it); risposte sbagliate e difficoltà sono nostre, e quelle righe restano sotto la stessa licenza.
// Una riga = numero, difficoltà (1 la sa quasi chiunque, 3 difficile), * se riguarda l'Italia, o se viene da Open Trivia Database, domanda | giusta | tre sbagliate.
// Il numero non cambia mai e non si riusa: i telefoni ricordano le domande già viste per numero. Le nuove prendono il numero dopo l'ultimo, in qualunque categoria. Controllo: node quiz/strumenti/controlla.js
const QDOM = (() => {
  const TESTO = `
# Storia
1 1* Quale città fu sepolta dall’eruzione del Vesuvio nel 79 dopo Cristo? | Pompei | Paestum | Ostia | Cuma
2 1* In che anno l’Italia ha scelto di diventare una repubblica? | 1946 | 1943 | 1950 | 1939
3 1* Chi guidò la spedizione dei Mille? | Giuseppe Garibaldi | Giuseppe Mazzini | Camillo Cavour | Carlo Pisacane
4 1 Chi arrivò in America nel 1492? | Cristoforo Colombo | Amerigo Vespucci | Ferdinando Magellano | Vasco da Gama
5 1* Chi fu il primo re dell’Italia unita? | Vittorio Emanuele II | Umberto I | Carlo Alberto | Vittorio Emanuele III
6 1* Quale animale, secondo la leggenda, allattò Romolo e Remo? | Una lupa | Un’orsa | Una capra | Una leonessa
7 1 In quale città cadde un muro famoso nel novembre del 1989? | Berlino | Vienna | Praga | Varsavia
8 1 In quale terra, nell’antichità, regnavano i faraoni? | Egitto | Grecia | Persia | India
9 1* Chi fu ucciso alle Idi di marzo del 44 avanti Cristo? | Giulio Cesare | Nerone | Pompeo | Marco Antonio
10 1 Quale regina d’Egitto fu amata da Giulio Cesare e da Marco Antonio? | Cleopatra | Nefertiti | Didone | Agrippina
11 1 In che anno finì la Seconda guerra mondiale? | 1945 | 1943 | 1947 | 1939
12 1 Quale re di Francia era soprannominato il Re Sole? | Luigi XIV | Luigi XVI | Enrico IV | Carlo il Calvo
13 1 Con quale trucco i Greci entrarono a Troia, secondo il mito? | Un cavallo di legno | Una galleria | Un finto funerale | Una nave vuota
14 1 Quale nave affondò nel 1912 dopo aver urtato un iceberg? | Titanic | Lusitania | Andrea Doria | Bismarck
15 1* Quale viaggiatore veneziano raccontò la Cina nel «Milione»? | Marco Polo | Giovanni Caboto | Matteo Ricci | Antonio Pigafetta
16 1 Chi fu il primo uomo a camminare sulla Luna? | Neil Armstrong | Buzz Aldrin | Jurij Gagarin | Michael Collins
17 1 Quale imperatore fu sconfitto a Waterloo nel 1815? | Napoleone | Carlo V | Federico II | Francesco Giuseppe
18 1 Su quale isola morì Napoleone? | Sant’Elena | Elba | Corsica | Malta
19 1* Quale famiglia dominò Firenze nel Rinascimento? | I Medici | Gli Sforza | I Gonzaga | Gli Este
20 1* Che cosa si festeggia in Italia il 25 aprile? | La Liberazione | La Repubblica | L’Unità d’Italia | La Costituzione
21 1* Con quale azione Mussolini arrivò al potere nel 1922? | La marcia su Roma | La presa di Porta Pia | L’impresa di Fiume | Le Cinque giornate
22 1 Come si chiamavano i nobili guerrieri del Giappone feudale? | Samurai | Bonzi | Mandarini | Ninja
23 1* Quale fiume attraversò Cesare dicendo «Il dado è tratto»? | Il Rubicone | Il Tevere | L’Arno | Il Po
24 1 Chi guidò con la non violenza la lotta per l’indipendenza dell’India? | Gandhi | Nehru | Tagore | Buddha
25 1 Quale regina britannica ha regnato dal 1952 al 2022? | Elisabetta II | Vittoria | Elisabetta I | Anna
26 1 Quale presidente americano fu ucciso a Dallas nel 1963? | John F. Kennedy | Abraham Lincoln | Lyndon Johnson | Richard Nixon
27 1 Quale prigione di Parigi fu presa d’assalto il 14 luglio 1789? | La Bastiglia | La Conciergerie | La Santé | La Salpêtrière
28 1 Da quale parte d’Europa partivano i Vichinghi? | Dalla Scandinavia | Dai Balcani | Dalla Spagna | Dalle Alpi
29 1* Quale popolo antico ha lasciato le necropoli di Cerveteri e Tarquinia? | Gli Etruschi | I Fenici | I Sanniti | I Longobardi
30 1* Quale gladiatore guidò una grande rivolta di schiavi contro Roma? | Spartaco | Commodo | Catilina | Brenno
31 1* Quale imperatore fece costruire un lungo muro in Britannia? | Adriano | Nerone | Costantino | Caligola
32 1* Quale repubblica marinara era chiamata la Serenissima? | Venezia | Genova | Pisa | Amalfi
33 1* Quale scienziato fu processato e costretto ad abiurare nel 1633? | Galileo Galilei | Alessandro Volta | Leonardo da Vinci | Evangelista Torricelli
34 1 Quale re inglese ruppe con il papa perché voleva un nuovo matrimonio? | Enrico VIII | Riccardo III | Carlo I | Giorgio III
35 1 Quale regina di Francia fu ghigliottinata nel 1793? | Maria Antonietta | Caterina de’ Medici | Anna d’Austria | Maria Luisa
36 1 Chi era presidente degli Stati Uniti durante la guerra di secessione? | Abraham Lincoln | George Washington | Thomas Jefferson | Theodore Roosevelt
37 1 In quale regione francese sbarcarono gli Alleati il 6 giugno 1944? | In Normandia | In Bretagna | In Provenza | In Alsazia
38 1 Quale leader sudafricano passò 27 anni in carcere e poi fu presidente? | Nelson Mandela | Desmond Tutu | Steve Biko | Kofi Annan
39 1 Chi pronunciò il discorso «I have a dream»? | Martin Luther King | Malcolm X | John F. Kennedy | Muhammad Ali
40 1 Chi fu il primo uomo ad andare nello spazio? | Jurij Gagarin | Neil Armstrong | John Glenn | Alan Shepard
41 1 Quale civiltà costruì Machu Picchu? | Gli Inca | I Maya | Gli Aztechi | Gli Apache
42 1 Chi fondò l’impero dei Mongoli? | Gengis Khan | Attila | Solimano | Saladino
43 1 Quale malattia devastò l’Europa a metà del Trecento? | La peste | Il colera | La malaria | La spagnola
44 1 Quale eroina francese fu messa al rogo nel 1431? | Giovanna d’Arco | Maria Antonietta | Eloisa | Madame Curie
45 1 Come si chiamava Istanbul quando era capitale dell’Impero bizantino? | Costantinopoli | Antiochia | Alessandria | Smirne
46 1 Per quale invenzione è famoso Gutenberg? | La stampa | Il telescopio | La bussola | Il telaio
47 1* Con quale moneta si pagava in Italia prima dell’euro? | La lira | Il fiorino | Il marco | Il franco
48 1* Quale piccola Fiat del 1957 diventò un simbolo del boom economico? | La 500 | La Panda | La Uno | La 127
49 1* Quale scooter della Piaggio nacque nel 1946? | La Vespa | La Lambretta | Il Ciao | Il Galletto
50 1 Come si chiama il periodo in cui negli Stati Uniti gli alcolici erano vietati? | Proibizionismo | Maccartismo | New Deal | Isolazionismo
51 2* In che anno fu proclamato il Regno d’Italia? | 1861 | 1848 | 1870 | 1859
52 2* Accanto a quale porta di Roma i bersaglieri aprirono la breccia del 1870? | Porta Pia | Porta Portese | Porta Maggiore | Porta San Paolo
53 2* Quale città fu la prima capitale del Regno d’Italia? | Torino | Firenze | Milano | Roma
54 2* Quale città fu capitale d’Italia subito prima di Roma? | Firenze | Torino | Napoli | Milano
55 2* Quale dinastia regnava a Napoli prima dell’arrivo di Garibaldi? | I Borbone | I Savoia | Gli Asburgo | Gli Angiò
56 2* Chi fu l’ultimo re d’Italia? | Umberto II | Vittorio Emanuele III | Umberto I | Amedeo di Savoia
57 2* Chi sconfisse i Romani a Canne? | Annibale | Pirro | Spartaco | Attila
58 2* Chi sconfisse Annibale nella battaglia di Zama? | Scipione | Giulio Cesare | Fabio Massimo | Gaio Mario
59 2* Chi guidava i Galli assediati da Cesare ad Alesia? | Vercingetorige | Brenno | Arminio | Asterix
60 2* Chi fu il primo imperatore romano? | Augusto | Nerone | Traiano | Tiberio
61 2* In che anno, per convenzione, finisce l’Impero romano d’Occidente? | 476 | 313 | 800 | 1054
62 2* Quale imperatore concesse la libertà di culto con l’editto di Milano? | Costantino | Nerone | Diocleziano | Marco Aurelio
63 2 Chi fu incoronato imperatore a Roma il giorno di Natale dell’800? | Carlo Magno | Federico Barbarossa | Ottone I | Pipino il Breve
64 2* Quale alleanza di comuni sconfisse il Barbarossa a Legnano? | La Lega Lombarda | La Lega di Cambrai | La Lega Santa | La Lega Anseatica
65 2* Chi organizzò a Firenze il «falò delle vanità»? | Savonarola | Machiavelli | Lorenzo de’ Medici | San Bernardino
66 2* Quale filosofo fu bruciato a Campo de’ Fiori nel 1600? | Giordano Bruno | Tommaso Campanella | Savonarola | Pico della Mirandola
67 2* Quante furono le giornate dell’insurrezione di Milano nel 1848? | Cinque | Quattro | Sette | Dieci
68 2* In quale città ci furono le «Quattro giornate» del settembre 1943? | Napoli | Milano | Palermo | Bologna
69 2* Come si chiamava la società segreta dei primi patrioti dell’Ottocento? | Carboneria | Camorra | Mano Nera | Loggia P2
70 2* Chi fondò la Giovine Italia? | Giuseppe Mazzini | Giuseppe Garibaldi | Silvio Pellico | Camillo Cavour
71 2* Dove avvenne nel 1860 l’incontro tra Garibaldi e Vittorio Emanuele II? | A Teano | A Marsala | A Caserta | A Gaeta
72 2* In quale porto siciliano sbarcarono i Mille? | Marsala | Messina | Siracusa | Catania
73 2* Chi fu l’asso dell’aviazione con il cavallino rampante sull’aereo? | Francesco Baracca | Italo Balbo | Umberto Nobile | Enzo Ferrari
74 2* Quale poeta volò su Vienna nel 1918 lanciando volantini? | Gabriele D’Annunzio | Giuseppe Ungaretti | Giovanni Pascoli | Umberto Saba
75 2* Su quale fiume i soldati italiani resistettero dopo Caporetto? | Il Piave | L’Isonzo | L’Adige | Il Tagliamento
76 2* In che anno l’Italia entrò nella Prima guerra mondiale? | 1915 | 1914 | 1917 | 1911
77 2* Su che cosa votarono gli italiani nel referendum del 1974? | Il divorzio | L’aborto | Il nucleare | La monarchia
78 2* Come si chiamava la moglie brasiliana di Garibaldi? | Anita | Rosita | Carmela | Consuelo
79 2* Su quale isola si ritirò Garibaldi? | Caprera | Capraia | Ponza | Giglio
80 2* In quale città Masaniello guidò la rivolta del 1647? | Napoli | Palermo | Bari | Livorno
81 2* Contro chi combatté la flotta cristiana nella battaglia di Lepanto? | Gli Ottomani | Gli Inglesi | I Francesi | I Vichinghi
82 2* Come si chiamano gli accordi del 1929 tra Stato italiano e Chiesa? | Patti Lateranensi | Patto di Londra | Patto d’Acciaio | Patti Agrari
83 2* Nel castello di quale nobildonna Enrico IV si umiliò davanti al papa? | Matilde di Canossa | Caterina Sforza | Lucrezia Borgia | Isabella d’Este
84 2* Chi fu l’ultimo dei sette re di Roma? | Tarquinio il Superbo | Anco Marzio | Numa Pompilio | Tullo Ostilio
85 2* Quale romano, dopo aver salvato la patria, tornò ad arare il suo campo? | Cincinnato | Catone | Silla | Coriolano
86 2* In quale città fu firmato nel 1957 il trattato che creò la CEE? | Roma | Parigi | Bruxelles | Lussemburgo
87 2 Da che anno si paga in contanti con l’euro? | 2002 | 1999 | 2000 | 2005
88 2 Chi pubblicò a Wittenberg le 95 tesi contro le indulgenze? | Martin Lutero | Giovanni Calvino | Tommaso Moro | Erasmo da Rotterdam
89 2 Quante mogli ebbe Enrico VIII? | Sei | Quattro | Otto | Tre
90 2 Chi scoprì nel 1922 la tomba di Tutankhamon? | Howard Carter | Heinrich Schliemann | Giovanni Belzoni | Arthur Evans
91 2 Quale reperto permise di decifrare i geroglifici? | La stele di Rosetta | Il disco di Festo | Il busto di Nefertiti | Il papiro di Torino
92 2 Chi riportò alla luce le rovine di Troia? | Heinrich Schliemann | Howard Carter | Champollion | Lord Elgin
93 2 In quale città fu assassinato l’arciduca Francesco Ferdinando nel 1914? | Sarajevo | Belgrado | Vienna | Budapest
94 2 Quale generale governò la Spagna dopo la guerra civile? | Francisco Franco | Augusto Pinochet | António Salazar | Juan Perón
95 2 Chi, nel 1955, rifiutò di cedere il posto sull’autobus a Montgomery? | Rosa Parks | Angela Davis | Nina Simone | Harriet Tubman
96 2 Chi era il leader sovietico della perestrojka? | Michail Gorbaciov | Nikita Krusciov | Leonid Breznev | Boris Eltsin
97 2 Quale paese lanciò lo Sputnik, il primo satellite artificiale? | Unione Sovietica | Stati Uniti | Germania | Regno Unito
98 2 Chi fu la prima donna nello spazio? | Valentina Tereškova | Sally Ride | Amelia Earhart | Samantha Cristoforetti
99 2 Quale conquistatore spagnolo abbatté l’impero azteco? | Hernán Cortés | Francisco Pizarro | Cristoforo Colombo | Francisco Goya
100 2 Quale filosofo fu il maestro di Alessandro Magno? | Aristotele | Socrate | Pitagora | Epicuro
101 2 Quale veleno bevve Socrate? | Cicuta | Arsenico | Cianuro | Curaro
102 2 Quale guerra si combatté tra Francia e Inghilterra dal 1337 al 1453? | La guerra dei cent’anni | La guerra dei trent’anni | La guerra dei sette anni | La guerra delle due rose
103 2 Quale merce fu gettata in mare a Boston nel 1773 per protesta? | Il tè | Il caffè | Il tabacco | Lo zucchero
104 2 In che anno le colonie americane dichiararono l’indipendenza? | 1776 | 1789 | 1492 | 1861
105 2 Chi guidava la spedizione che per prima fece il giro del mondo? | Ferdinando Magellano | Francis Drake | James Cook | Vasco da Gama
106 2 Chi raggiunse per primo il Polo Sud? | Roald Amundsen | Robert Scott | Ernest Shackleton | Edmund Hillary
107 2 Per quale reato fu condannato Al Capone nel 1931? | Evasione fiscale | Omicidio | Spaccio di alcol | Rapina in banca
108 2 Quale scandalo costrinse Nixon a dimettersi? | Watergate | Irangate | Lockheed | Enron
109 2 Per quale faraone fu costruita la Grande piramide di Giza? | Cheope | Ramses II | Tutankhamon | Akhenaton
110 2 Chi fu l’ultimo zar di Russia? | Nicola II | Ivan il Terribile | Pietro il Grande | Alessandro I
111 2 Quale mistico siberiano aveva grande influenza sull’ultima zarina? | Rasputin | Trockij | Bakunin | Pugacëv
112 2 Quale popolo della Mesopotamia inventò la scrittura cuneiforme? | I Sumeri | I Fenici | Gli Egizi | I Persiani
113 2 Quale navigatore portoghese arrivò in India passando dal Capo di Buona Speranza? | Vasco da Gama | Magellano | Amerigo Vespucci | Cristoforo Colombo
114 3* Quale battaglia ispirò a Henry Dunant la nascita della Croce Rossa? | Solferino | Custoza | Novara | Curtatone
115 3* Quale soprannome ebbe Umberto II per la brevità del suo regno? | Re di maggio | Re soldato | Re buono | Re galantuomo
116 3* Quale imperatore svevo era detto «stupor mundi»? | Federico II | Federico Barbarossa | Enrico VI | Corrado III
117 3* Chi comandava il dirigibile Italia, caduto tra i ghiacci nel 1928? | Umberto Nobile | Italo Balbo | Carlo Del Prete | Luigi Amedeo d’Aosta
118 3* Contro chi si ribellarono i siciliani nei Vespri del 1282? | I Francesi | Gli Spagnoli | Gli Arabi | I Normanni
119 3* Chi guidava i Longobardi quando arrivarono in Italia? | Alboino | Teodorico | Liutprando | Totila
120 3* Chi depose Romolo Augustolo, ultimo imperatore d’Occidente? | Odoacre | Alarico | Teodorico | Attila
121 3* Quale popolo saccheggiò Roma nel 410? | I Visigoti | Gli Unni | I Longobardi | I Franchi
122 3* Chi si bruciò la mano davanti al re etrusco Porsenna? | Muzio Scevola | Orazio Coclite | Attilio Regolo | Furio Camillo
123 3 Di quale re babilonese è il codice dell’«occhio per occhio»? | Hammurabi | Nabucodonosor | Assurbanipal | Gilgamesh
124 3 In quale anno i Turchi conquistarono Costantinopoli? | 1453 | 1204 | 1517 | 1571
125 3 Quali casate si affrontarono nella guerra delle due rose? | York e Lancaster | Tudor e Stuart | Windsor e Hannover | Valois e Borbone
126 3 Come si chiamava la capitale degli Aztechi? | Tenochtitlán | Cuzco | Chichén Itzá | Tikal
127 3 Quale pace del 1648 chiuse la guerra dei trent’anni? | Pace di Vestfalia | Pace di Augusta | Pace di Utrecht | Pace di Costanza
128 3 Quale presidente americano lanciò il New Deal? | Franklin D. Roosevelt | Herbert Hoover | Harry Truman | Woodrow Wilson
129 3 Chi era imperatore d’Austria allo scoppio della Prima guerra mondiale? | Francesco Giuseppe | Guglielmo II | Massimiliano | Carlo Alberto
130 3 Quale città vietnamita fu ribattezzata Ho Chi Minh? | Saigon | Hanoi | Da Nang | Hué
# Geografia
131 1* Qual è il fiume più lungo d’Italia? | Il Po | Il Tevere | L’Adige | L’Arno
132 1* In quale città si trova la Fontana di Trevi? | Roma | Firenze | Napoli | Torino
133 1* Qual è il capoluogo della Sicilia? | Palermo | Catania | Messina | Siracusa
134 1* Quale lago italiano è il più grande? | Il lago di Garda | Il lago Maggiore | Il lago di Como | Il Trasimeno
135 1* Quale vulcano si trova vicino a Catania? | L’Etna | Il Vesuvio | Lo Stromboli | Il Vulture
136 1* Qual è lo Stato più piccolo del mondo? | Città del Vaticano | Principato di Monaco | San Marino | Liechtenstein
137 1* Su quale mare si affaccia Rimini? | Adriatico | Tirreno | Ionio | Ligure
138 1* In quale regione si trovano i trulli di Alberobello? | Puglia | Basilicata | Calabria | Sicilia
139 1* In quale regione si trova la Costa Smeralda? | Sardegna | Sicilia | Liguria | Campania
140 1* In quale città italiana si gira in gondola? | Venezia | Trieste | Genova | Livorno
141 1* In quale regione si trovano le Cinque Terre? | Liguria | Toscana | Campania | Marche
142 1* Quale città è famosa per i Sassi? | Matera | Potenza | Lecce | Cosenza
143 1* Qual è la cima più alta delle Alpi? | Monte Bianco | Monte Rosa | Cervino | Gran Paradiso
144 1* Quante sono le regioni italiane? | Venti | Diciotto | Ventidue | Venticinque
145 1* Quale regione italiana è la più piccola? | Valle d’Aosta | Molise | Liguria | Umbria
146 1* Quale tra queste regioni non ha sbocco sul mare? | Umbria | Molise | Marche | Basilicata
147 1* Davanti a quale città si trova l’isola di Capri? | Napoli | Palermo | Cagliari | Gaeta
148 1* Quale fiume attraversa Firenze? | L’Arno | Il Tevere | Il Po | L’Adige
149 1* Quale fiume attraversa Torino? | Il Po | L’Adige | Il Ticino | L’Arno
150 1* In quale città si corre il Palio in Piazza del Campo? | Siena | Asti | Lucca | Arezzo
151 1 Quale oceano si trova tra Europa e America? | Atlantico | Pacifico | Indiano | Artico
152 1 In quale paese si trova la Torre Eiffel? | Francia | Belgio | Svizzera | Germania
153 1 Quale paese ha la forma di uno stivale? | Italia | Grecia | Norvegia | Cile
154 1 Qual è la montagna più alta del mondo sul livello del mare? | Everest | K2 | Kilimangiaro | Aconcagua
155 1 Qual è la capitale della Spagna? | Madrid | Barcellona | Siviglia | Valencia
156 1 Qual è il deserto caldo più grande del mondo? | Il Sahara | Il Gobi | Il Kalahari | L’Atacama
157 1 In quale continente si trova il Kenya? | Africa | Asia | America | Oceania
158 1 In quale paese si trova la città di Kyoto? | Giappone | Cina | Corea del Sud | Vietnam
159 1 Quale fiume attraversa Parigi? | La Senna | Il Reno | La Loira | Il Tamigi
160 1 Quale fiume attraversa Londra? | Il Tamigi | Il Reno | Il Danubio | La Senna
161 1 In quale città si trova la Statua della Libertà? | New York | Washington | Boston | San Francisco
162 1 In quale paese si trova il Taj Mahal? | India | Pakistan | Iran | Thailandia
163 1 In quale paese si trova il Partenone? | Grecia | Turchia | Egitto | Italia
164 1 Quale paese sudamericano è il più grande? | Brasile | Argentina | Perù | Colombia
165 1 Che lingua si parla in Brasile? | Portoghese | Spagnolo | Italiano | Francese
166 1 Quale foglia compare sulla bandiera del Canada? | Acero | Quercia | Vite | Alloro
167 1 In quale paese vivono i canguri allo stato selvatico? | Australia | Sudafrica | Nuova Zelanda | Madagascar
168 1 Quale isola greca è la più grande? | Creta | Rodi | Corfù | Santorini
169 1 Su quale fiume si trova Il Cairo? | Il Nilo | Il Giordano | L’Eufrate | Il Niger
170 1 In quale paese si trovano i fiordi di Bergen e Geiranger? | Norvegia | Islanda | Scozia | Finlandia
171 1 Quale stretto separa l’Europa dall’Africa? | Gibilterra | Bosforo | Messina | Bering
172 1 Quale paese è famoso per i mulini di Kinderdijk e per i tulipani? | Paesi Bassi | Danimarca | Belgio | Germania
173 1 Di quale paese fa parte la Lapponia di Rovaniemi, casa di Babbo Natale? | Finlandia | Norvegia | Svezia | Russia
174 1 In quale città si trovano le Ramblas e la Sagrada Família? | Barcellona | Madrid | Lisbona | Siviglia
175 1 Quali montagne separano la Francia dalla Spagna? | I Pirenei | Le Alpi | Gli Appennini | I Carpazi
176 2* Quale stretto separa la Sicilia dalla Calabria? | Messina | Otranto | Bonifacio | Gibilterra
177 2* In quale massiccio si trova la vetta più alta degli Appennini? | Gran Sasso | Maiella | Monte Cimone | Monte Amiata
178 2* In quale regione si trova il lago Trasimeno? | Umbria | Lazio | Toscana | Abruzzo
179 2* Qual è il capoluogo della Basilicata? | Potenza | Matera | Foggia | Crotone
180 2* Qual è il capoluogo del Molise? | Campobasso | Isernia | L’Aquila | Benevento
181 2* Di quale arcipelago fa parte l’isola di Stromboli? | Eolie | Egadi | Pelagie | Pontine
182 2* Di quale arcipelago fa parte Lampedusa? | Pelagie | Eolie | Egadi | Tremiti
183 2* Davanti a quale regione si trovano le isole Tremiti? | Puglia | Calabria | Marche | Toscana
184 2* Quale fiume attraversa Verona? | L’Adige | Il Po | Il Brenta | Il Mincio
185 2* Quale città è detta «la dotta, la grassa, la rossa»? | Bologna | Modena | Parma | Ferrara
186 2* Quale città è attraversata dal Naviglio Grande? | Milano | Venezia | Mantova | Ravenna
187 2* Quale città italiana ha come simbolo la Mole Antonelliana? | Torino | Genova | Milano | Novara
188 2* In quale regione si trova il Parco nazionale del Gran Paradiso, oltre al Piemonte? | Valle d’Aosta | Lombardia | Liguria | Trentino-Alto Adige
189 2* In quale città si trova Piazza Unità d’Italia, aperta su un lato verso il mare? | Trieste | Udine | Pordenone | Gorizia
190 2* Quale piccolo Stato si trova tra Emilia-Romagna e Marche? | San Marino | Vaticano | Monaco | Liechtenstein
191 2* In quale regione si trovano le Langhe? | Piemonte | Lombardia | Toscana | Veneto
192 2* In quale regione si trova la Barbagia? | Sardegna | Abruzzo | Calabria | Sicilia
193 2* In quale regione si trova il Salento? | Puglia | Campania | Basilicata | Calabria
194 2* In quale regione si trova la Valle dei Templi? | Sicilia | Campania | Lazio | Calabria
195 2* Di quale regione fanno parte le Dolomiti di Cortina d’Ampezzo? | Veneto | Piemonte | Lombardia | Valle d’Aosta
196 2* Quale isola toscana ospitò Napoleone in esilio? | Elba | Giglio | Capraia | Giannutri
197 2* Quale valico alpino collega l’Italia con l’Austria? | Il Brennero | Il Monginevro | Il Piccolo San Bernardo | Il Sempione
198 2* In quale golfo si trovano Portofino e Rapallo? | Golfo del Tigullio | Golfo di Gaeta | Golfo di Salerno | Golfo di Squillace
199 2* In quale regione si trova la Reggia di Caserta? | Campania | Lazio | Molise | Puglia
200 2* Quale mare bagna Taranto? | Ionio | Tirreno | Adriatico | Ligure
201 2* Quale città è il capoluogo dell’Abruzzo? | L’Aquila | Pescara | Chieti | Teramo
202 2 Qual è la capitale dell’Australia? | Canberra | Sydney | Melbourne | Perth
203 2 Qual è la capitale della Turchia? | Ankara | Istanbul | Smirne | Antalya
204 2 Qual è la capitale del Canada? | Ottawa | Toronto | Montréal | Vancouver
205 2 Qual è l’oceano più grande? | Pacifico | Atlantico | Indiano | Artico
206 2 Quale canale collega il Mediterraneo al Mar Rosso? | Canale di Suez | Canale di Panama | Canale di Corinto | Canale di Kiel
207 2 Quale stretto divide l’Asia dall’America? | Bering | Magellano | Hormuz | Malacca
208 2 Quale fiume attraversa Vienna, Budapest e Belgrado? | Il Danubio | Il Reno | L’Elba | La Vistola
209 2 In quale paese si trova Petra, la città scavata nella roccia? | Giordania | Egitto | Siria | Arabia Saudita
210 2 In quale paese si trova Marrakech? | Marocco | Tunisia | Algeria | Egitto
211 2 Di quale Stato fanno parte le isole Azzorre? | Portogallo | Spagna | Francia | Regno Unito
212 2 Qual è l’isola più grande del mondo? | Groenlandia | Madagascar | Borneo | Nuova Guinea
213 2 In quale oceano si trovano le Maldive? | Indiano | Pacifico | Atlantico | Artico
214 2 In quale paese si trova il Machu Picchu? | Perù | Messico | Bolivia | Cile
215 2 Quale Stato americano ha come capitale Honolulu? | Hawaii | Florida | California | Alaska
216 2 Quale città americana è famosa per il Golden Gate? | San Francisco | Los Angeles | Seattle | Chicago
217 2 Quale paese è circondato interamente dal Sudafrica? | Lesotho | Botswana | Namibia | Zambia
218 2 In quale paese si trova il castello di Dracula, a Bran? | Romania | Ungheria | Bulgaria | Austria
219 2 Qual è il lago più profondo del mondo? | Il Bajkal | Il Superiore | Il Vittoria | Il Titicaca
220 2 Quale montagna africana è la più alta del continente? | Kilimangiaro | Monte Kenya | Ruwenzori | Monte Atlante
221 1 Quale paese confina sia con il Portogallo sia con la Francia? | Spagna | Svizzera | Belgio | Andorra
222 2 In quale paese si trova la città di Dubrovnik? | Croazia | Slovenia | Albania | Grecia
223 2 Con quale paese l’Italia ha il confine più lungo? | Svizzera | Francia | Austria | Slovenia
224 2 Quale arcipelago spagnolo si trova al largo del Marocco? | Canarie | Baleari | Azzorre | Cicladi
225 2 Di quale isola è capitale L’Avana? | Cuba | Giamaica | Porto Rico | Santo Domingo
226 2 In quale città si trova il quartiere a luci rosse De Wallen? | Amsterdam | Amburgo | Copenaghen | Bruxelles
227 2 Quale paese ha la bandiera rossa con una croce bianca e quadrata? | Svizzera | Danimarca | Austria | Norvegia
228 2 Quale città è divisa tra Europa e Asia? | Istanbul | Atene | Mosca | Gerusalemme
229 2 Quale catena montuosa corre lungo tutto il Sud America? | Le Ande | Le Montagne Rocciose | Gli Urali | I monti Appalachi
230 2 Quale Stato americano ha come città principale Las Vegas? | Nevada | Arizona | Texas | Utah
231 2 Quale città è chiamata la Grande Mela? | New York | Chicago | Londra | Los Angeles
232 2 Quale grande isola africana è la patria dei lemuri? | Madagascar | Zanzibar | Mauritius | Capo Verde
233 2 In quale paese si trovano le cascate più alte del mondo, il Salto Ángel? | Venezuela | Brasile | Argentina | Canada
234 3* Quale comune italiano è circondato dal territorio svizzero? | Campione d’Italia | Livigno | Chiavenna | Domodossola
235 3* Quale fiume nasce sul monte Fumaiolo? | Il Tevere | L’Arno | Il Metauro | L’Ombrone
236 3* Quale fiume esce dal lago di Garda? | Il Mincio | L’Adda | L’Oglio | Il Ticino
237 3* Quale fiume attraversa il lago di Como? | L’Adda | Il Ticino | L’Oglio | Il Mincio
238 2* In quale regione si trova il punto più orientale d’Italia? | Puglia | Friuli-Venezia Giulia | Calabria | Marche
239 3* Quale città è chiamata «la Firenze del Sud» per il suo barocco? | Lecce | Noto | Matera | Cosenza
240 3* In quale provincia si trova Civita di Bagnoregio? | Viterbo | Terni | Rieti | Siena
241 3* In quale città si trova il quartiere Ortigia, costruito su un’isola? | Siracusa | Taranto | Cagliari | Trapani
242 3 Qual è la capitale del Brasile? | Brasilia | Rio de Janeiro | San Paolo | Salvador
243 3 Qual è la capitale della Nuova Zelanda? | Wellington | Auckland | Christchurch | Canberra
244 3 Qual è la capitale del Marocco? | Rabat | Casablanca | Marrakech | Fès
245 3 Quale paese si chiamava Ceylon? | Sri Lanka | Myanmar | Bangladesh | Maldive
246 3 Quale paese si chiamava Birmania? | Myanmar | Thailandia | Laos | Nepal
247 3 Quale stretto collega il Mar Nero al Mar di Marmara? | Bosforo | Dardanelli | Hormuz | Kerč
248 3 A quale paese appartiene l’Isola di Pasqua? | Cile | Perù | Ecuador | Francia
249 2 Quale paese ha come capitale Reykjavík? | Islanda | Estonia | Lettonia | Norvegia
250 3 Quale di questi paesi africani si affaccia sul Mediterraneo? | Libia | Sudan | Ciad | Mauritania
251 3 In quale paese si trova Timbuctù? | Mali | Niger | Senegal | Etiopia
252 3 Quale lago è condiviso da Perù e Bolivia? | Titicaca | Maracaibo | Nicaragua | Poopó
253 3 In quale paese si trova Angkor Wat? | Cambogia | Thailandia | Vietnam | Indonesia
254 3 Quale fiume scorre nel Grand Canyon? | Colorado | Mississippi | Rio Grande | Missouri
255 3 Quale mare si trova tra Svezia e Finlandia? | Il Baltico | Il Mare del Nord | Il Mare di Barents | Il Mar Bianco
# Scienza e natura
256 1 Qual è il pianeta più vicino al Sole? | Mercurio | Venere | Marte | Giove
257 1 Qual è il pianeta più grande del Sistema solare? | Giove | Saturno | Nettuno | Urano
258 1 Quale pianeta è famoso per i suoi anelli luminosi? | Saturno | Marte | Venere | Mercurio
259 1 Quale pianeta è chiamato il pianeta rosso? | Marte | Giove | Venere | Nettuno
260 1 Qual è la formula dell’acqua? | H2O | CO2 | NaCl | O2
261 1 Di quale gas dell’aria abbiamo bisogno per vivere? | Ossigeno | Elio | Azoto | Metano
262 1 Quante zampe ha un ragno? | Otto | Sei | Dieci | Dodici
263 1 Qual è l’animale più grande del mondo? | Balenottera azzurra | Elefante africano | Squalo balena | Capodoglio
264 1 Qual è il mammifero terrestre più alto? | La giraffa | L’elefante | Il cammello | L’alce
265 1 Qual è l’animale terrestre più veloce nella corsa breve? | Il ghepardo | Il leone | L’antilope | Il levriero
266 1 Come si chiama il cucciolo della mucca? | Vitello | Puledro | Agnello | Capretto
267 1 Quale insetto produce il miele? | L’ape | La vespa | La farfalla | La formica
268 1 Da quale animale si ricava la seta dei vestiti? | Un bruco | Una lumaca | Una pecora | Un’ape
269 1 Quale organo pompa il sangue? | Il cuore | Il fegato | I polmoni | I reni
270 1 Quale organo filtra il sangue e produce l’urina? | I reni | I polmoni | Il pancreas | La milza
271 1 Quanti denti ha di solito un adulto, compresi quelli del giudizio? | 32 | 28 | 30 | 36
272 1 Quale vitamina abbonda nelle arance e nei kiwi? | Vitamina C | Vitamina D | Vitamina K | Vitamina B12
273 1 A quanti gradi bolle l’acqua a livello del mare? | 100 | 90 | 80 | 120
274 1 Quale scienziato è legato alla storia della mela che cade? | Isaac Newton | Albert Einstein | Charles Darwin | Thomas Edison
275 1 Chi ha formulato la teoria della relatività? | Albert Einstein | Isaac Newton | Niels Bohr | Stephen Hawking
276 1 Quale forza ci tiene attaccati al suolo? | La gravità | Il magnetismo | L’attrito | L’inerzia
277 1 Come si chiama la trasformazione del bruco in farfalla? | Metamorfosi | Fotosintesi | Muta | Mitosi
278 1 Quale pigmento rende verdi le foglie? | La clorofilla | La melanina | Il carotene | L’emoglobina
279 1 Come si chiama lo scienziato che studia i fossili? | Paleontologo | Archeologo | Geologo | Entomologo
280 1 Quale animale cambia colore ed è famoso per la lingua lunghissima? | Camaleonte | Iguana | Geco | Tartaruga
281 1 Quale uccello depone le uova più grandi? | Lo struzzo | L’aquila | Il pinguino | Il pellicano
282 1 Quanti minuti ci sono in un giorno? | 1.440 | 1.240 | 2.400 | 3.600
283 1 Quanti gradi misura un angolo retto? | 90 | 45 | 180 | 360
284 1 Quale strumento serve per misurare la temperatura? | Termometro | Barometro | Igrometro | Tachimetro
285 1 Che cosa misura la scala Richter? | I terremoti | Il vento | La pioggia | Il rumore
286 1 Di che cosa è fatta una nuvola? | Goccioline d’acqua | Fumo | Ossigeno | Polvere fine
287 1 Quale animale va in letargo? | Il ghiro | Il lupo | Il cinghiale | La lepre
288 1 Quale frutto secco si usa per il marzapane? | La mandorla | La noce | Il pistacchio | La nocciola
289 1* Quale scienziato di Pisa puntò il cannocchiale verso Giove? | Galileo Galilei | Enrico Fermi | Alessandro Volta | Antonio Meucci
290 1* Che cosa inventò Alessandro Volta? | La pila | La radio | La lampadina | Il telefono
291 1* A chi si deve il telegrafo senza fili, antenato della radio? | Guglielmo Marconi | Antonio Meucci | Galileo Ferraris | Enrico Fermi
292 1* Quale formaggio si fa con il latte di bufala? | La mozzarella | Il pecorino | Il gorgonzola | L’asiago
293 1* Da quale animale si ricava il latte per il pecorino? | La pecora | La capra | La mucca | La bufala
294 1* Quale animale è il simbolo del Parco nazionale d’Abruzzo? | L’orso bruno | Lo stambecco | Il cervo | L’aquila reale
295 1* Quale astronauta italiana ha comandato la Stazione spaziale internazionale? | Samantha Cristoforetti | Margherita Hack | Rita Levi-Montalcini | Fabiola Gianotti
296 1* Quale cereale cresce nei campi allagati intorno a Vercelli? | Il riso | Il mais | L’orzo | Il farro
297 1o Quante zampe ha una farfalla? | Sei | Quattro | Otto | Dieci
298 1o Quale animale è protagonista del paradosso di Schrödinger? | Un gatto | Un cane | Un topo | Un gufo
299 1o In quale galassia si trova la Terra? | La Via Lattea | Andromeda | La Girandola | Sombrero
300 2* Quale scienziata italiana vinse il Nobel per il fattore di crescita nervoso? | Rita Levi-Montalcini | Margherita Hack | Maria Montessori | Laura Bassi
301 2* Quale fisico guidò a Chicago la costruzione della prima pila atomica? | Enrico Fermi | Ettore Majorana | Emilio Segrè | Guglielmo Marconi
302 2* Di che cosa si occupava Margherita Hack? | Astrofisica | Medicina | Botanica | Chimica
303 2* Quale fisico siciliano scomparve misteriosamente nel 1938? | Ettore Majorana | Enrico Fermi | Edoardo Amaldi | Emilio Segrè
304 2* Chi inventò il barometro a mercurio? | Evangelista Torricelli | Alessandro Volta | Luigi Galvani | Galileo Galilei
305 2* Su quali animali faceva esperimenti con l’elettricità Luigi Galvani? | Rane | Topi | Conigli | Piccioni
306 2* Quale inventore fiorentino è legato alla nascita del telefono? | Antonio Meucci | Guglielmo Marconi | Antonio Pacinotti | Eugenio Barsanti
307 2* Quale animale è il simbolo del Parco nazionale del Gran Paradiso? | Lo stambecco | L’orso | La marmotta | Il gipeto
308 2* Quale vento freddo soffia forte a Trieste? | La bora | Lo scirocco | Il libeccio | Il maestrale
309 2* Da quale direzione soffia lo scirocco? | Sud-est | Nord-est | Nord-ovest | Sud-ovest
310 2* Quale fungo sotterraneo si cerca ad Alba con i cani? | Il tartufo bianco | Il porcino | L’ovolo | La spugnola
311 1* Quale pianta produce le olive? | L’ulivo | Il leccio | L’alloro | Il carrubo
312 3* Quale insetto trasporta la Xylella, il batterio degli ulivi del Salento? | Una sputacchina | Una cicala | Un punteruolo | Una cimice asiatica
313 2* Quale medico di Bologna studiò i capillari e ha dato il nome a parti del rene? | Marcello Malpighi | Luigi Galvani | Andrea Vesalio | Girolamo Fracastoro
314 2* Quale ingrediente rende piccante la ’nduja? | Il peperoncino | Il pepe nero | La senape | Il rafano
315 2* Quale fenomeno a Pozzuoli alza e abbassa lentamente il suolo? | Il bradisismo | Il carsismo | L’erosione | La marea
316 2* Quale vulcano italiano è famoso per le sue piccole eruzioni quasi continue? | Stromboli | Vesuvio | Campi Flegrei | Amiata
317 2* Con quale uva si fa il Barolo? | Nebbiolo | Sangiovese | Barbera | Primitivo
318 1* Quale erba dà il verde al pesto genovese? | Il basilico | Il prezzemolo | La menta | La salvia
319 2 Qual è l’osso più lungo del corpo umano? | Il femore | La tibia | L’omero | Il radio
320 2 Qual è l’organo più esteso del corpo umano? | La pelle | Il fegato | L’intestino | Il polmone
321 1 Dove si trova il bicipite che si gonfia per mostrare i muscoli? | Nel braccio | Nella schiena | Nel collo | Nell’addome
322 2 Quale organo produce l’insulina? | Il pancreas | Il fegato | Lo stomaco | La tiroide
323 2 Qual è il gas più abbondante nell’aria? | Azoto | Ossigeno | Anidride carbonica | Argon
324 2 Quale elemento ha come simbolo Au? | Oro | Argento | Alluminio | Rame
325 2 Quale elemento ha come simbolo Fe? | Ferro | Fluoro | Fosforo | Piombo
326 2 Quale metallo è liquido a temperatura ambiente? | Mercurio | Piombo | Stagno | Zinco
327 2 Di quale elemento è fatto il diamante? | Carbonio | Silicio | Ossigeno | Zolfo
328 2 Qual è l’elemento più leggero? | Idrogeno | Elio | Ossigeno | Litio
329 2 Qual è il pianeta più caldo del Sistema solare? | Venere | Mercurio | Marte | Giove
330 2 Quanto impiega circa la luce del Sole ad arrivare sulla Terra? | 8 minuti | 8 secondi | 8 ore | 1 minuto
331 2 Chi scrisse «L’origine delle specie»? | Charles Darwin | Gregor Mendel | Carlo Linneo | Jean-Baptiste Lamarck
332 2 Con quali piante fece i suoi esperimenti sull’ereditarietà Mendel? | Piselli | Pomodori | Fagioli | Rose
333 2 Chi scoprì la penicillina? | Alexander Fleming | Louis Pasteur | Robert Koch | Edward Jenner
334 2 Contro quale malattia fu creato il primo vaccino? | Il vaiolo | La rabbia | La polio | Il morbillo
335 2 Quale scienziata vinse due premi Nobel, per la fisica e per la chimica? | Marie Curie | Rosalind Franklin | Ada Lovelace | Lise Meitner
336 2 Come si chiamava la pecora clonata nel 1996? | Dolly | Molly | Polly | Lucy
337 2 Quale cagnetta fu lanciata in orbita nel 1957? | Laika | Belka | Lassie | Strelka
338 2 Quale mammifero sa volare davvero? | Il pipistrello | Lo scoiattolo volante | Il petauro | Il colugo
339 2 Quale mammifero depone le uova? | L’ornitorinco | Il pangolino | Il formichiere | Il koala
340 2 Di che cosa si nutre il koala? | Foglie di eucalipto | Germogli di bambù | Insetti | Radici
341 2 Quale uccello vola anche all’indietro? | Il colibrì | La rondine | Il martin pescatore | Il pappagallo
342 2 In quale parte del mondo vivono gli orsi polari? | Artico | Antartide | Patagonia | Ande
343 2 Quale animale ha le impronte digitali molto simili alle nostre? | Il koala | Il cane | Il delfino | Il maiale
344 2 Come si chiama la paura degli spazi chiusi? | Claustrofobia | Agorafobia | Acrofobia | Aracnofobia
345 2 Che cosa studia un entomologo? | Gli insetti | Le parole | I serpenti | Le rocce
346 2 Quale dinosauro aveva tre corna? | Triceratopo | Stegosauro | Velociraptor | Diplodoco
347 2 Quanti lati ha un ettagono? | Sette | Sei | Otto | Nove
348 2 Quanto fa il quadrato di 12? | 144 | 124 | 132 | 156
349 2 Quale numero romano si scrive con la lettera L? | 50 | 100 | 500 | 10
350 2 Quale gas serra producono in abbondanza le mucche digerendo? | Metano | Azoto | Ossigeno | Ozono
351 2 Quale gas, in alto nell’atmosfera, ci protegge dai raggi ultravioletti? | Ozono | Metano | Argon | Elio
352 2 Che cosa si misura in hertz? | La frequenza | La forza | La pressione | La potenza
353 2 In quale unità si misura la resistenza elettrica? | Ohm | Volt | Watt | Ampere
354 2 Quale parte dell’occhio si stringe quando c’è molta luce? | La pupilla | La retina | Il cristallino | La palpebra
355 2 Quale malattia colpiva i marinai per mancanza di vitamina C? | Lo scorbuto | La pellagra | Il rachitismo | La malaria
356 2o Quanti cuori ha un polpo? | Tre | Uno | Due | Otto
357 2o Di quale animale è la lana cashmere? | La capra | La pecora | L’alpaca | Il coniglio
358 2o Da quale paese viene la razza di cane chihuahua? | Messico | Spagna | Cina | Cuba
359 2o Di che cosa è fatto il corno del rinoceronte? | Cheratina | Avorio | Osso | Cartilagine
360 2o Che cosa significa in greco la parola «ippopotamo»? | Cavallo di fiume | Maiale d’acqua | Bocca grande | Toro del fango
361 2o A quale creatura marina corrisponde il nome scientifico Hippocampus? | Cavalluccio marino | Delfino | Stella marina | Tricheco
362 2o Quale minerale è il più tenero nella scala di Mohs? | Il talco | Il gesso | Il quarzo | La calcite
363 2o Di quale pianeta è satellite Ganimede? | Giove | Saturno | Marte | Urano
364 2o Quale gas congelato è il ghiaccio secco? | Anidride carbonica | Azoto | Ossigeno | Monossido di carbonio
365 2o Di quale colore è la pelle dell’orso polare sotto il pelo? | Nera | Bianca | Rosa | Grigia
366 2o Da che cosa prende il nome la tecnologia Bluetooth? | Un re vichingo | Un pesce | Un pirata | Una città danese
367 3* Quale matematico pisano diffuse in Europa le cifre indo-arabe? | Leonardo Fibonacci | Luca Pacioli | Niccolò Tartaglia | Gerolamo Cardano
368 3* Quale gas nobile radioattivo può accumularsi nelle cantine delle case di tufo? | Radon | Neon | Argon | Elio
369 3* Quale chimico, padre della plastica Moplen, vinse il Nobel nel 1963? | Giulio Natta | Enrico Fermi | Primo Levi | Carlo Rubbia
370 3* Quale fisico italiano ha vinto il Nobel nel 2021? | Giorgio Parisi | Carlo Rubbia | Carlo Rovelli | Antonino Zichichi
371 3* In quale massiccio si trovano i più grandi laboratori sotterranei di fisica d’Italia? | Gran Sasso | Monte Rosa | Maiella | Etna
372 3* Quale astronomo scoprì Cerere da Palermo nel 1801? | Giuseppe Piazzi | Giovanni Schiaparelli | Galileo Galilei | Angelo Secchi
373 3* Quale astronomo italiano vide i «canali» di Marte? | Giovanni Schiaparelli | Giuseppe Piazzi | Gian Domenico Cassini | Angelo Secchi
374 2 Quale particella ha carica negativa? | L’elettrone | Il protone | Il neutrone | Il fotone
375 3 Quante paia di cromosomi ha di solito una cellula umana? | 23 | 21 | 24 | 46
376 3 Quale elemento ha come simbolo K? | Potassio | Calcio | Cadmio | Cripto
377 2 Qual è la stella più vicina al Sole? | Proxima Centauri | Sirio | Betelgeuse | Stella Polare
378 3 Quale osso si trova nell’orecchio ed è il più piccolo del corpo? | La staffa | Il martello | L’incudine | La rotula
379 3 Chi propose la tavola periodica degli elementi? | Dmitrij Mendeleev | Antoine Lavoisier | John Dalton | Ernest Rutherford
380 3 Quante ossa ha circa lo scheletro di un adulto? | 206 | 106 | 306 | 406
381 3 Come si chiamano le rocce nate dal raffreddamento del magma? | Magmatiche | Sedimentarie | Metamorfiche | Calcaree
382 3 Qual è il più piccolo numero primo? | 2 | 1 | 3 | 0
383 3o Quale satellite del Sistema solare ha un’atmosfera densa? | Titano | Europa | La Luna | Fobos
384 3o Quale vaso porta sangue povero di ossigeno dal cuore ai polmoni? | L’arteria polmonare | La vena polmonare | L’aorta | La carotide
385 3o In quale isola visse fino al Novecento il tilacino, marsupiale carnivoro oggi estinto? | Tasmania | Madagascar | Borneo | Sumatra
# Arte e libri
386 1* Chi ha dipinto la Gioconda? | Leonardo da Vinci | Raffaello | Botticelli | Tiziano
387 1* Chi ha affrescato la volta della Cappella Sistina? | Michelangelo | Raffaello | Giotto | Leonardo da Vinci
388 1* Chi ha scritto la «Divina Commedia»? | Dante Alighieri | Giovanni Boccaccio | Francesco Petrarca | Ludovico Ariosto
389 1* Chi ha scritto «I promessi sposi»? | Alessandro Manzoni | Giovanni Verga | Giacomo Leopardi | Ugo Foscolo
390 1* Come si chiamano i due promessi sposi di Manzoni? | Renzo e Lucia | Paolo e Francesca | Romeo e Giulietta | Orlando e Angelica
391 1* Chi è l’amata di Dante nella «Divina Commedia»? | Beatrice | Laura | Silvia | Fiammetta
392 1* Chi ha creato il burattino Pinocchio? | Carlo Collodi | Gianni Rodari | Emilio Salgari | Italo Calvino
393 1* Di quale mestiere è Geppetto? | Falegname | Fabbro | Calzolaio | Mugnaio
394 1* Che cosa succede a Pinocchio quando dice le bugie? | Gli si allunga il naso | Gli crescono i piedi | Diventa rosso | Perde la voce
395 1* Chi ha scolpito il David della Galleria dell’Accademia di Firenze? | Michelangelo | Donatello | Bernini | Canova
396 1* In quale città si trova la Galleria degli Uffizi? | Firenze | Roma | Venezia | Milano
397 1* Quale dipinto di Leonardo occupa una parete a Milano? | L’ultima cena | La scuola di Atene | Il Giudizio universale | La primavera
398 1* Quale autore siciliano ha inventato il commissario Montalbano? | Andrea Camilleri | Leonardo Sciascia | Luigi Pirandello | Giovanni Verga
399 1* Quale pirata di Salgari è detto la Tigre della Malesia? | Sandokan | Il Corsaro Nero | Capitan Uncino | Yanez
400 1 In quale museo è esposta la Gioconda? | Louvre | Prado | British Museum | Musei Vaticani
401 1 Chi ha dipinto «I girasoli» e «Notte stellata»? | Vincent van Gogh | Claude Monet | Paul Gauguin | Édouard Manet
402 1 Chi ha scritto «Romeo e Giulietta»? | William Shakespeare | Charles Dickens | Oscar Wilde | Molière
403 1 Quale principe di Shakespeare dice «Essere o non essere»? | Amleto | Macbeth | Otello | Romeo
404 1 Chi ha scritto i romanzi di Harry Potter? | J. K. Rowling | J. R. R. Tolkien | C. S. Lewis | Roald Dahl
405 1 Chi ha scritto «Il Signore degli Anelli»? | J. R. R. Tolkien | J. K. Rowling | George R. R. Martin | Terry Brooks
406 1 Quale investigatore vive al 221B di Baker Street? | Sherlock Holmes | Hercule Poirot | Philip Marlowe | Maigret
407 1 Chi ha inventato il personaggio di Hercule Poirot? | Agatha Christie | Arthur Conan Doyle | Georges Simenon | Ellery Queen
408 1 Chi ha scritto «Il piccolo principe»? | Saint-Exupéry | Jules Verne | Victor Hugo | Marcel Proust
409 1 Quale capitano dà la caccia a Moby Dick? | Achab | Nemo | Uncino | Flint
410 1 Che animale è Moby Dick? | Un capodoglio | Un’orca | Uno squalo | Un calamaro
411 1 Chi ha scritto «Ventimila leghe sotto i mari»? | Jules Verne | Herman Melville | H. G. Wells | Jack London
412 1 Quale scienziato crea un mostro nel romanzo di Mary Shelley? | Frankenstein | Jekyll | Moreau | Van Helsing
413 1 Quale eroe greco impiega dieci anni per tornare a Itaca? | Ulisse | Achille | Enea | Ettore
414 1 A chi è attribuita l’«Odissea»? | Omero | Virgilio | Sofocle | Esopo
415 1 Quale bambina segue un coniglio bianco in un mondo assurdo? | Alice | Dorothy | Wendy | Heidi
416 1 Chi ruba ai ricchi per dare ai poveri nella foresta di Sherwood? | Robin Hood | Ivanhoe | Zorro | Lancillotto
417 1 Da quale paese veniva il pittore Pablo Picasso? | Spagna | Francia | Messico | Portogallo
418 1 Quale favola di Andersen parla di un cigno cresciuto tra le anatre? | Il brutto anatroccolo | L’usignolo | La gallina d’oro | Il piccolo cigno
419 1 Che cosa perde Cenerentola a mezzanotte? | Una scarpetta | Un anello | Una collana | Un guanto
420 1 Quali sono i tre colori primari usati in pittura? | Rosso, giallo, blu | Rosso, verde, viola | Giallo, verde, blu | Bianco, rosso, nero
421 1 Di che cosa è fatto un origami? | Carta piegata | Legno intagliato | Vetro soffiato | Stoffa cucita
422 1o Quale pittore si tagliò un orecchio? | Vincent van Gogh | Salvador Dalí | Pablo Picasso | Paul Cézanne
423 1o Chi ha dipinto «L’urlo»? | Edvard Munch | Gustav Klimt | Egon Schiele | Vasilij Kandinskij
424 1o Nella mitologia greca, chi aveva serpenti al posto dei capelli? | Medusa | Circe | Medea | Arianna
425 1 Nella mitologia greca, chi è il re degli dei? | Zeus | Ares | Apollo | Poseidone
426 1 Quale dio nordico impugna il martello? | Thor | Loki | Odino | Freyr
427 2* Quale poeta accompagna Dante nell’Inferno? | Virgilio | Omero | Ovidio | Orazio
428 2* Quante sono le cantiche della «Divina Commedia»? | Tre | Quattro | Cinque | Nove
429 2* Dove comincia il viaggio di Dante? | In una selva oscura | Su una montagna | In riva al mare | In una chiesa
430 2* Quale donna è cantata nel «Canzoniere» di Petrarca? | Laura | Beatrice | Fiammetta | Angelica
431 2* Quanti giovani si raccontano novelle nel «Decameron»? | Dieci | Sette | Cinque | Cento
432 2* Chi ha scritto il «Decameron»? | Giovanni Boccaccio | Francesco Petrarca | Dante Alighieri | Pietro Aretino
433 2* Quale prepotente vuole impedire le nozze di Renzo e Lucia? | Don Rodrigo | Don Abbondio | L’Innominato | Azzeccagarbugli
434 2* Quale prete ha paura di celebrare le nozze di Renzo e Lucia? | Don Abbondio | Fra Cristoforo | Don Rodrigo | Don Camillo
435 2* Chi ha scritto «L’infinito» e «A Silvia»? | Giacomo Leopardi | Giovanni Pascoli | Ugo Foscolo | Giosuè Carducci
436 2* Chi ha scritto «Se questo è un uomo»? | Primo Levi | Carlo Levi | Cesare Pavese | Elio Vittorini
437 2* Chi ha scritto «Il nome della rosa»? | Umberto Eco | Italo Calvino | Alberto Moravia | Leonardo Sciascia
438 2* Chi ha scritto «Il barone rampante»? | Italo Calvino | Dino Buzzati | Gianni Rodari | Umberto Eco
439 2* Chi ha scritto «Uno, nessuno e centomila»? | Luigi Pirandello | Italo Svevo | Federico De Roberto | Alberto Moravia
440 2* Quale vizio cerca di togliersi Zeno Cosini nel romanzo di Svevo? | Il fumo | Il gioco | L’alcol | La gola
441 2* Chi ha scritto «Il Gattopardo»? | Tomasi di Lampedusa | Leonardo Sciascia | Elio Vittorini | Federico De Roberto
442 2* Chi ha scritto il ciclo che comincia con «L’amica geniale»? | Elena Ferrante | Elsa Morante | Natalia Ginzburg | Dacia Maraini
443 2* Chi ha scritto «Gomorra»? | Roberto Saviano | Andrea Camilleri | Erri De Luca | Giancarlo De Cataldo
444 2* Chi ha scritto «Favole al telefono»? | Gianni Rodari | Italo Calvino | Carlo Collodi | Bruno Munari
445 2* Chi vinse il Nobel per la letteratura nel 1997? | Dario Fo | Eugenio Montale | Umberto Eco | Mario Luzi
446 2* Quale poetessa milanese raccontò nei versi i suoi anni in manicomio? | Alda Merini | Grazia Deledda | Ada Negri | Elsa Morante
447 2* Quale parroco di Guareschi litiga con il sindaco Peppone? | Don Camillo | Don Matteo | Don Abbondio | Don Bosco
448 2* Chi ha dipinto «La nascita di Venere»? | Sandro Botticelli | Tiziano | Raffaello | Piero della Francesca
449 2* Chi ha affrescato la Cappella degli Scrovegni a Padova? | Giotto | Cimabue | Mantegna | Masaccio
450 2* Chi ha progettato la cupola del Duomo di Firenze? | Brunelleschi | Giotto | Michelangelo | Bramante
451 2* Chi ha scolpito la Pietà conservata in San Pietro? | Michelangelo | Bernini | Donatello | Canova
452 2* Chi ha dipinto «La scuola di Atene»? | Raffaello | Michelangelo | Leonardo da Vinci | Perugino
453 2* Quale pittore è famoso per le luci drammatiche e per una vita violenta? | Caravaggio | Tintoretto | Guido Reni | Canaletto
454 2* Chi ha scolpito «Apollo e Dafne» e progettato il colonnato di San Pietro? | Bernini | Borromini | Canova | Cellini
455 2* Chi ha scolpito «Amore e Psiche» e «Paolina Borghese»? | Antonio Canova | Gian Lorenzo Bernini | Donatello | Giambologna
456 2* Quale pittore livornese dipingeva donne dal collo lunghissimo? | Amedeo Modigliani | Giovanni Fattori | Giorgio de Chirico | Umberto Boccioni
457 2* Quale artista bolognese dipingeva soprattutto bottiglie e vasi? | Giorgio Morandi | Renato Guttuso | Lucio Fontana | Alberto Burri
458 2* Chi è famoso per i tagli sulla tela? | Lucio Fontana | Alberto Burri | Giorgio Morandi | Piero Manzoni
459 2* Chi ha dipinto le piazze deserte della pittura metafisica? | Giorgio de Chirico | Carlo Carrà | Giacomo Balla | Felice Casorati
460 2* Quale pittore veneziano è celebre per le vedute del Canal Grande? | Canaletto | Tiepolo | Giorgione | Veronese
461 2* Di quale movimento faceva parte Umberto Boccioni? | Futurismo | Cubismo | Surrealismo | Impressionismo
462 2* Quale architetto ha progettato con Rogers il Centre Pompidou? | Renzo Piano | Gae Aulenti | Massimiliano Fuksas | Aldo Rossi
463 2* In quale città si trovano i mosaici bizantini di San Vitale? | Ravenna | Venezia | Palermo | Aquileia
464 2* Quale ladro dalla tuta nera è nato dalle sorelle Giussani? | Diabolik | Kriminal | Dylan Dog | Lupin III
465 2* Quale indagatore dell’incubo è stato creato da Tiziano Sclavi? | Dylan Dog | Martin Mystère | Nathan Never | Julia
466 2* Chi ha creato il marinaio a fumetti Corto Maltese? | Hugo Pratt | Milo Manara | Guido Crepax | Andrea Pazienza
467 2 Quale movimento artistico prese il nome da un quadro di Monet? | Impressionismo | Espressionismo | Cubismo | Simbolismo
468 2 Chi dipinse «Guernica»? | Pablo Picasso | Joan Miró | Francisco Goya | Salvador Dalí
469 2 Chi dipinse «Il bacio» con sfondo d’oro? | Gustav Klimt | Edvard Munch | Marc Chagall | Henri Matisse
470 2 Chi dipinse «La ragazza con l’orecchino di perla»? | Jan Vermeer | Rembrandt | Rubens | Frans Hals
471 2 Quale artista è famosa per gli autoritratti e per le sopracciglia unite? | Frida Kahlo | Tamara de Lempicka | Georgia O’Keeffe | Marina Abramović
472 2 Chi dipinse le lattine di zuppa Campbell? | Andy Warhol | Roy Lichtenstein | Keith Haring | Jackson Pollock
473 2 Chi dipinse orologi molli che si sciolgono? | Salvador Dalí | René Magritte | Joan Miró | Max Ernst
474 2 Quale architetto progettò la Sagrada Família? | Antoni Gaudí | Santiago Calatrava | Le Corbusier | Oscar Niemeyer
475 2 Chi ha scritto «1984» e «La fattoria degli animali»? | George Orwell | Aldous Huxley | Ray Bradbury | Jack London
476 2 Chi ha scritto «Cent’anni di solitudine»? | Gabriel García Márquez | Isabel Allende | Jorge Luis Borges | Pablo Neruda
477 2 Chi ha scritto «Delitto e castigo»? | Fëdor Dostoevskij | Lev Tolstoj | Anton Čechov | Nikolaj Gogol’
478 2 Chi ha scritto «Guerra e pace»? | Lev Tolstoj | Ivan Turgenev | Boris Pasternak | Fëdor Dostoevskij
479 2 Chi ha scritto «Il vecchio e il mare»? | Ernest Hemingway | John Steinbeck | Herman Melville | Jack London
480 2 Chi ha scritto «Orgoglio e pregiudizio»? | Jane Austen | Emily Brontë | Virginia Woolf | Mary Shelley
481 2 Chi ha scritto «Il ritratto di Dorian Gray»? | Oscar Wilde | Bram Stoker | Edgar Allan Poe | George Bernard Shaw
482 2 Chi ha scritto «It» e «Shining»? | Stephen King | Dean Koontz | Thomas Harris | Dan Brown
483 2 In che cosa si trasforma Gregor Samsa nella «Metamorfosi» di Kafka? | In un insetto | In un cane | In un albero | In un topo
484 2 Contro che cosa combatte don Chisciotte credendoli giganti? | Mulini a vento | Campanili | Statue di pietra | Alberi secolari
485 2 Chi ha scritto «I miserabili»? | Victor Hugo | Émile Zola | Honoré de Balzac | Alexandre Dumas
486 2 Quanti erano, contando d’Artagnan, gli amici moschettieri di Dumas? | Quattro | Tre | Cinque | Sei
487 2 Quale favolista greco raccontò della volpe e dell’uva? | Esopo | Omero | Fedro | Erodoto
488 2 Nel mito, chi volò troppo vicino al Sole con le ali di cera? | Icaro | Perseo | Teseo | Giasone
489 2 Quale mostro viveva nel labirinto di Creta? | Il Minotauro | La Chimera | Il Ciclope | L’Idra
490 2 Quale punto debole aveva Achille? | Il tallone | L’occhio | Il petto | Il ginocchio
491 2o Quale pittore mise sotto una pipa la scritta «Questa non è una pipa»? | René Magritte | Salvador Dalí | Marcel Duchamp | Man Ray
492 2o Quale pittore componeva i quadri con tanti puntini di colore? | Georges Seurat | Paul Cézanne | Edgar Degas | Henri Rousseau
493 2o Quale cantautore ha vinto il Nobel per la letteratura? | Bob Dylan | Leonard Cohen | Bruce Springsteen | Tom Waits
494 3* Chi ha scritto «La luna e i falò»? | Cesare Pavese | Beppe Fenoglio | Primo Levi | Italo Calvino
495 3* Quale scrittrice sarda vinse il Nobel per la letteratura? | Grazia Deledda | Matilde Serao | Elsa Morante | Sibilla Aleramo
496 3* Quale ufficiale attende i nemici nel «Deserto dei Tartari»? | Giovanni Drogo | Mattia Pascal | Andrea Sperelli | Fabrizio Salina
497 3* Quale eroe di Ariosto va sulla Luna a cercare il senno di Orlando? | Astolfo | Ruggero | Rinaldo | Medoro
498 3* Chi dipinse il «Cristo morto» visto di scorcio, dai piedi? | Andrea Mantegna | Giovanni Bellini | Piero della Francesca | Antonello da Messina
499 3* Chi dipinse «Il quarto stato», con i lavoratori in cammino? | Pellizza da Volpedo | Giovanni Fattori | Giovanni Segantini | Francesco Hayez
500 3* Chi dipinse «Il bacio» conservato a Brera? | Francesco Hayez | Gustav Klimt | Giovanni Boldini | Giovanni Segantini
501 3* Quale pittrice, figlia di Orazio, dipinse «Giuditta che decapita Oloferne»? | Artemisia Gentileschi | Sofonisba Anguissola | Rosalba Carriera | Lavinia Fontana
502 3* Di quale città era Carlo Goldoni? | Venezia | Napoli | Bergamo | Milano
503 3* Quale poeta scrisse «M’illumino d’immenso»? | Giuseppe Ungaretti | Salvatore Quasimodo | Eugenio Montale | Umberto Saba
504 3 Chi dipinse «Las Meninas»? | Diego Velázquez | El Greco | Francisco Goya | Bartolomé Murillo
505 3 Chi scolpì «Il pensatore»? | Auguste Rodin | Edgar Degas | Camille Claudel | Constantin Brâncuși
506 3 Chi ha scritto «Il giovane Holden»? | J. D. Salinger | Jack Kerouac | John Fante | Truman Capote
507 3 Chi ha scritto «Il grande Gatsby»? | F. Scott Fitzgerald | William Faulkner | Ernest Hemingway | John Steinbeck
508 3 Chi ha scritto «Il maestro e Margherita»? | Michail Bulgakov | Boris Pasternak | Vladimir Nabokov | Maksim Gor’kij
509 3o Chi dipinse «Nighthawks», con un bar illuminato nella notte? | Edward Hopper | Norman Rockwell | Grant Wood | Mark Rothko
510 3o Quale cane a tre teste sorveglia l’Ade nei miti greci? | Cerbero | Argo | Ortro | Fenrir
# Cinema, TV e musica
511 1 Quale film racconta l’amore tra Jack e Rose su una nave? | Titanic | Ghost | Poseidon | Via col vento
512 1 Chi interpreta Jack in «Titanic»? | Leonardo DiCaprio | Brad Pitt | Tom Cruise | Johnny Depp
513 1 Chi è il padre di Luke Skywalker in «Guerre stellari»? | Dart Fener | Yoda | Obi-Wan Kenobi | Han Solo
514 1 Quale archeologo con frusta e cappello è interpretato da Harrison Ford? | Indiana Jones | Han Solo | Allan Quatermain | Nathan Drake
515 1 Quale agente segreto beve il Martini «agitato, non mescolato»? | James Bond | Ethan Hunt | Jason Bourne | Austin Powers
516 1 Quale attore interpreta Rocky Balboa? | Sylvester Stallone | Arnold Schwarzenegger | Mickey Rourke | Robert De Niro
517 1 Chi ha diretto «E.T. l’extra-terrestre» e «Jurassic Park»? | Steven Spielberg | George Lucas | James Cameron | Ridley Scott
518 1 Quale pesciolino pagliaccio si perde in un film Pixar? | Nemo | Dory | Flounder | Marlin
519 1 Come si chiama il cowboy di «Toy Story»? | Woody | Buzz | Jessie | Rex
520 1 Quale famiglia gialla vive a Springfield? | I Simpson | I Griffin | I Flintstones | I Jefferson
521 1 Quale orco verde vive in una palude con Ciuchino? | Shrek | Hulk | Grinch | Mike Wazowski
522 1 Come si chiama la regina di ghiaccio di «Frozen»? | Elsa | Anna | Ariel | Merida
523 1 Quale leoncino diventa re nel film Disney? | Simba | Mufasa | Scar | Kimba
524 1 Chi è il quarto Beatle, oltre a John, Paul e George? | Ringo | Pete | Mick | Roger
525 1 Di quale gruppo era cantante Freddie Mercury? | Queen | Pink Floyd | Genesis | The Who
526 1 Quale cantante era chiamato il re del pop? | Michael Jackson | Elvis Presley | Prince | George Michael
527 1 Quante corde ha di solito una chitarra classica? | Sei | Quattro | Cinque | Otto
528 1 Quante note diverse ci sono nella scala di do maggiore? | Sette | Cinque | Dodici | Dieci
529 1 Quale strumento suonava Jimi Hendrix? | La chitarra | La batteria | Il pianoforte | Il basso
530 1 Quale compositore tedesco continuò a comporre pur diventando sordo? | Beethoven | Mozart | Bach | Brahms
531 1 Chi ha composto «Le quattro stagioni»? | Vivaldi | Mozart | Rossini | Verdi
532 1 Quale gruppo svedese cantava «Mamma Mia» e «Dancing Queen»? | ABBA | Roxette | Ace of Base | Europe
533 1 In quale serie sei amici si ritrovano al Central Perk? | Friends | How I Met Your Mother | Seinfeld | Cheers
534 1 In quale serie un professore di chimica diventa produttore di droga? | Breaking Bad | Dexter | Narcos | The Wire
535 1 In quale serie compaiono i draghi di Daenerys? | Il Trono di Spade | Vikings | The Witcher | Merlin
536 1 In quale serie coreana chi perde ai giochi dei bambini viene eliminato? | Squid Game | Alice in Borderland | Hellbound | La casa di carta
537 1 Che maschera portano i rapinatori della «Casa di carta»? | Salvador Dalí | Guy Fawkes | Zorro | Joker
538 1* Chi interpreta Fantozzi al cinema? | Paolo Villaggio | Renato Pozzetto | Lino Banfi | Alberto Sordi
539 1* Chi ha diretto e interpretato «La vita è bella»? | Roberto Benigni | Massimo Troisi | Nanni Moretti | Carlo Verdone
540 1* In quale città si tiene il Festival della canzone italiana? | Sanremo | Rimini | Viareggio | Napoli
541 1* Chi canta «Nel blu dipinto di blu», nota come «Volare»? | Domenico Modugno | Adriano Celentano | Claudio Villa | Gianni Morandi
542 1* Quale cantante è soprannominato «il Molleggiato»? | Adriano Celentano | Gianni Morandi | Renato Zero | Zucchero
543 1* Di quale città era Pino Daniele? | Napoli | Roma | Palermo | Bari
544 1* Quale rocker di Zocca canta «Albachiara»? | Vasco Rossi | Ligabue | Zucchero | Piero Pelù
545 1* Chi canta «La solitudine», con cui vinse a Sanremo tra i giovani nel 1993? | Laura Pausini | Giorgia | Elisa | Irene Grandi
546 1* Chi canta «50 Special» con i Lùnapop? | Cesare Cremonini | Max Pezzali | Tiziano Ferro | Samuele Bersani
547 1* Quale gruppo di Roma ha vinto l’Eurovision nel 2021? | Måneskin | Negramaro | Modà | Subsonica
548 1* Quale prete in bicicletta risolve casi in TV, interpretato da Terence Hill? | Don Matteo | Don Camillo | Padre Brown | Don Abbondio
549 1* Chi ha diretto «La dolce vita»? | Federico Fellini | Vittorio De Sica | Luchino Visconti | Michelangelo Antonioni
550 1* In quale fontana fa il bagno Anita Ekberg nella «Dolce vita»? | Fontana di Trevi | Fontana del Tritone | Barcaccia | Fontana delle Naiadi
551 1* Chi ha composto l’«Aida» e «La traviata»? | Giuseppe Verdi | Giacomo Puccini | Gioachino Rossini | Gaetano Donizetti
552 1* Quale tenore modenese cantava con José Carreras e Plácido Domingo? | Luciano Pavarotti | Andrea Bocelli | Enrico Caruso | Beniamino Gigli
553 1* Quale trio ha fatto «Tre uomini e una gamba»? | Aldo, Giovanni e Giacomo | La Premiata Ditta | I Trettré | La Smorfia
554 1* Quale comico pugliese è il protagonista di «Quo vado?» e «Tolo Tolo»? | Checco Zalone | Lino Banfi | Emilio Solfrizzi | Antonio Albanese
555 1o In quale film una DeLorean viaggia nel tempo? | Ritorno al futuro | Terminator | Interstellar | L’uomo che visse nel futuro
556 1o Come si chiama l’alano fifone della Mystery Machine? | Scooby-Doo | Pluto | Pippo | Muttley
557 2* Chi canta «Il pescatore» e «Bocca di Rosa»? | Fabrizio De André | Francesco Guccini | Lucio Dalla | Giorgio Gaber
558 2* Chi canta «Caruso» e «4 marzo 1943»? | Lucio Dalla | Lucio Battisti | Francesco De Gregori | Gino Paoli
559 2* Chi canta «La locomotiva»? | Francesco Guccini | Fabrizio De André | Pierangelo Bertoli | Antonello Venditti
560 2* Chi scriveva i testi delle canzoni più celebri di Lucio Battisti? | Mogol | Vito Pallavicini | Paolo Conte | Cristiano Malgioglio
561 2* Chi canta «Rimmel» e «Generale»? | Francesco De Gregori | Antonello Venditti | Lucio Battisti | Edoardo Bennato
562 2* Chi canta «Notte prima degli esami»? | Antonello Venditti | Claudio Baglioni | Francesco De Gregori | Luca Carboni
563 2* Chi portò al successo «Azzurro», con la musica di Paolo Conte? | Adriano Celentano | Bruno Lauzi | Gino Paoli | Fred Bongusto
564 2* Chi canta «Centro di gravità permanente»? | Franco Battiato | Giuni Russo | Ivano Fossati | Enrico Ruggeri
565 2* Chi canta «Gloria» e «Ti amo», successi degli anni Settanta? | Umberto Tozzi | Raf | Sandro Giacobbe | Riccardo Cocciante
566 2* Quale gruppo di Pavia cantava «Hanno ucciso l’Uomo Ragno»? | 883 | Articolo 31 | Lùnapop | Sottotono
567 2* Con quale brano Mahmood vinse Sanremo nel 2019? | Soldi | Brividi | Zitti e buoni | Tuta gold
568 2* Chi compose le musiche dei western di Sergio Leone? | Ennio Morricone | Nino Rota | Nicola Piovani | Armando Trovajoli
569 2* Chi diresse «Il buono, il brutto, il cattivo»? | Sergio Leone | Sergio Corbucci | Enzo Barboni | Dario Argento
570 2* Quale coppia è protagonista di «Lo chiamavano Trinità…»? | Bud Spencer e Terence Hill | Franchi e Ingrassia | Gassman e Tognazzi | Totò e Peppino De Filippo
571 2* Quale attore napoletano è il postino nel film «Il postino»? | Massimo Troisi | Totò | Peppino De Filippo | Toni Servillo
572 2* Chi diresse «Nuovo Cinema Paradiso»? | Giuseppe Tornatore | Gabriele Salvatores | Ettore Scola | Pupi Avati
573 2* Chi diresse «Ladri di biciclette»? | Vittorio De Sica | Roberto Rossellini | Federico Fellini | Mario Monicelli
574 2* Quale attrice vinse l’Oscar per «La ciociara»? | Sophia Loren | Anna Magnani | Gina Lollobrigida | Claudia Cardinale
575 2* Chi ha diretto «La grande bellezza»? | Paolo Sorrentino | Matteo Garrone | Ferzan Özpetek | Paolo Virzì
576 2* Chi ha diretto «Profondo rosso» e «Suspiria»? | Dario Argento | Mario Bava | Lucio Fulci | Pupi Avati
577 2* Quale commedia del 1975 racconta le «zingarate» di cinque toscani? | Amici miei | I soliti ignoti | Il sorpasso | I mostri
578 2* Come si chiama il discorso senza senso del conte Mascetti in «Amici miei»? | Supercazzola | Grammelot | Scioglilingua | Filastrocca
579 2* Quale comico era «il principe della risata»? | Totò | Alberto Sordi | Aldo Fabrizi | Erminio Macario
580 2* Quale attore è il commissario Montalbano in TV dal 1999? | Luca Zingaretti | Michele Placido | Claudio Amendola | Beppe Fiorello
581 2* Quale conduttore salutava con «Allegria!»? | Mike Bongiorno | Corrado | Pippo Baudo | Raimondo Vianello
582 2* Chi presentava «La corrida» con «dilettanti allo sbaraglio»? | Corrado | Mike Bongiorno | Enzo Tortora | Marco Columbro
583 2* Quale programma di satira ha come pupazzo il Gabibbo? | Striscia la notizia | Mai dire gol | Le Iene | Blob
584 2* In quale quiz televisivo si arriva al gioco finale della «Ghigliottina»? | L’eredità | Passaparola | Chi vuol essere milionario? | Avanti un altro!
585 2* Chi cantava «Tuca tuca» e «Tanti auguri»? | Raffaella Carrà | Loretta Goggi | Heather Parisi | Mina
586 2* Quale cantante è chiamata «la Tigre di Cremona»? | Mina | Milva | Ornella Vanoni | Iva Zanicchi
587 2* Quale opera di Puccini ha come protagonista una principessa cinese? | Turandot | Madama Butterfly | Tosca | La bohème
588 2* Quale personaggio di Rossini canta «Largo al factotum»? | Figaro | Rigoletto | Cavaradossi | Papageno
589 1* Quale teatro d’opera si trova a Milano? | La Scala | La Fenice | Il San Carlo | Il Regio
590 2 Chi ha diretto «Pulp Fiction»? | Quentin Tarantino | Martin Scorsese | David Fincher | Guy Ritchie
591 2 Chi ha diretto «Inception» e «Interstellar»? | Christopher Nolan | Denis Villeneuve | Ridley Scott | David Fincher
592 2 Quale film di Kubrick è ambientato all’Overlook Hotel? | Shining | Arancia meccanica | Eyes Wide Shut | Full Metal Jacket
593 2 Quale regista diresse «Psyco» e «Gli uccelli»? | Alfred Hitchcock | Orson Welles | Billy Wilder | Fritz Lang
594 2 Chi interpreta Forrest Gump? | Tom Hanks | Kevin Costner | Robin Williams | Jim Carrey
595 2 Quale colore di pillola sceglie Neo in «Matrix»? | Rossa | Blu | Verde | Nera
596 2 Chi interpreta Vito Corleone nel primo «Il padrino»? | Marlon Brando | Al Pacino | Robert De Niro | Joe Pesci
597 2 Chi interpreta il Gladiatore Massimo Decimo Meridio? | Russell Crowe | Mel Gibson | Kirk Douglas | Gerard Butler
598 2 Chi interpreta Jack Sparrow? | Johnny Depp | Orlando Bloom | Colin Farrell | Heath Ledger
599 2 Quale attrice canta «Supercalifragilistichespiralidoso» nel film «Mary Poppins»? | Julie Andrews | Audrey Hepburn | Judy Garland | Angela Lansbury
600 2 Chi era la protagonista di «Colazione da Tiffany»? | Audrey Hepburn | Marilyn Monroe | Grace Kelly | Ingrid Bergman
601 2 Quale regista giapponese ha creato «La città incantata»? | Hayao Miyazaki | Akira Kurosawa | Satoshi Kon | Makoto Shinkai
602 2 Quale eroe giapponese vola su una nuvola e cerca le sfere del drago? | Goku | Naruto | Holly | Ken il guerriero
603 2 In quale film Robin Williams è un professore che fa salire gli alunni sui banchi? | L’attimo fuggente | Will Hunting | Hook | Risvegli
604 2 Quale band ha inciso «The Dark Side of the Moon»? | Pink Floyd | Led Zeppelin | Genesis | Deep Purple
605 2 Chi canta «Like a Virgin» e «Vogue»? | Madonna | Cyndi Lauper | Kylie Minogue | Whitney Houston
606 2 Di quale gruppo era il leader Kurt Cobain? | Nirvana | Pearl Jam | Soundgarden | Foo Fighters
607 2 Chi canta «Born in the U.S.A.»? | Bruce Springsteen | Bob Dylan | Bryan Adams | John Mellencamp
608 2 Chi ha cantato «Rehab» e «Back to Black»? | Amy Winehouse | Lily Allen | Joss Stone | Adele
609 2 Di quale paese è il gruppo degli U2? | Irlanda | Inghilterra | Scozia | Australia
610 2 Chi canta «Shape of You» e «Perfect»? | Ed Sheeran | Sam Smith | James Blunt | Justin Bieber
611 2 Chi è la cantante di «Bad Romance» e «Poker Face»? | Lady Gaga | Katy Perry | Rihanna | Kesha
612 2 Quale musicista era «il re del rock and roll»? | Elvis Presley | Chuck Berry | Little Richard | Jerry Lee Lewis
613 2 Chi ha composto «Il flauto magico»? | Mozart | Beethoven | Rossini | Wagner
614 2 Di quale strumento era virtuoso Niccolò Paganini? | Violino | Pianoforte | Flauto | Violoncello
615 2 Chi cantava «No Woman, No Cry»? | Bob Marley | Jimmy Cliff | Harry Belafonte | Eddy Grant
616 2o In quale paese fu girata la trilogia del «Signore degli Anelli»? | Nuova Zelanda | Irlanda | Scozia | Canada
617 2o In quale film d’animazione la strega del mare si chiama Ursula? | La sirenetta | Peter Pan | Alla ricerca di Nemo | Oceania
618 2o Chi balla il twist con John Travolta in «Pulp Fiction»? | Uma Thurman | Michelle Pfeiffer | Sharon Stone | Demi Moore
619 2o Dopo quale ora non si devono nutrire i Gremlins? | Mezzanotte | Il tramonto | Mezzogiorno | L’alba
620 2o Chi interpreta Ethan Hunt in «Mission: Impossible»? | Tom Cruise | Matt Damon | Daniel Craig | Keanu Reeves
621 2o Quale Tartaruga Ninja porta la benda arancione? | Michelangelo | Leonardo | Donatello | Raffaello
622 2o Chi dei Beatles cammina scalzo sulla copertina di «Abbey Road»? | Paul McCartney | John Lennon | George Harrison | Ringo Starr
623 2o Quale album dei Nirvana ha un neonato in piscina in copertina? | Nevermind | In Utero | Bleach | Incesticide
624 2o Quanti tasti ha di solito un pianoforte? | 88 | 76 | 96 | 64
625 2o Chi canta la canzone di «Skyfall»? | Adele | Shirley Bassey | Tina Turner | Madonna
626 3* Quale film di Fellini è ambientato nella Rimini degli anni Trenta? | Amarcord | La strada | I vitelloni | 8½
627 3* Chi diresse «Il sorpasso»? | Dino Risi | Mario Monicelli | Pietro Germi | Ettore Scola
628 3* Quale film di Salvatores vinse l’Oscar nel 1992? | Mediterraneo | Puerto Escondido | Marrakech Express | Nirvana
629 3* Chi compose l’opera «Cavalleria rusticana»? | Pietro Mascagni | Ruggero Leoncavallo | Umberto Giordano | Vincenzo Bellini
630 3* Quale gruppo progressive italiano ha inciso «Impressioni di settembre»? | Premiata Forneria Marconi | Banco del Mutuo Soccorso | Le Orme | Area
631 3* Chi portò al successo nel 1960 «Il cielo in una stanza» di Gino Paoli? | Mina | Ornella Vanoni | Milva | Patty Pravo
632 3 Quale film muto del 1927 mostra una città del futuro? | Metropolis | Nosferatu | Il monello | Tempi moderni
633 3 Chi compose la «Cavalcata delle Valchirie»? | Richard Wagner | Johannes Brahms | Richard Strauss | Franz Liszt
634 3 Chi diresse «Il settimo sigillo», con la partita a scacchi contro la Morte? | Ingmar Bergman | Andrej Tarkovskij | Lars von Trier | Luis Buñuel
635 3 Chi compose il celebre «Bolero» del 1928? | Maurice Ravel | Claude Debussy | Georges Bizet | Erik Satie
636 3o Chi suona l’assolo di chitarra in «Beat It» di Michael Jackson? | Eddie Van Halen | Slash | Carlos Santana | Brian May
637 3o Chi ha composto la colonna sonora di «Blade Runner»? | Vangelis | Hans Zimmer | John Williams | Giorgio Moroder
638 3o A quante miglia orarie deve arrivare la DeLorean per viaggiare nel tempo? | 88 | 66 | 99 | 77
# Sport e giochi
639 1 Quanti giocatori ha in campo una squadra di calcio all’inizio della partita? | Undici | Dieci | Dodici | Nove
640 1 In quale sport si fa canestro? | Basket | Pallavolo | Pallamano | Rugby
641 1 In quale sport gareggiava Usain Bolt? | Atletica leggera | Nuoto | Ciclismo | Ginnastica artistica
642 1 Di che colore è la maglia del leader al Giro d’Italia? | Rosa | Gialla | Verde | Rossa
643 1 Di che colore è la maglia del leader al Tour de France? | Gialla | Rosa | Rossa | Verde
644 1 In quale sport l’arbitro espelle un giocatore con il cartellino rosso? | Calcio | Tennis | Pugilato | Nuoto
645 1 Quanti cerchi ci sono nel simbolo delle Olimpiadi? | Cinque | Quattro | Sei | Sette
646 1 Ogni quanti anni si tengono i Mondiali di calcio? | Quattro | Due | Tre | Cinque
647 1 In quale sport si usa il volano? | Badminton | Squash | Hockey | Cricket
648 1 In quale gioco si dice «scacco matto»? | Scacchi | Dama | Bridge | Biliardo
649 1 Quale pezzo degli scacchi si muove a L? | Il cavallo | L’alfiere | La torre | Il pedone
650 1 Quante caselle ha una scacchiera? | 64 | 81 | 100 | 48
651 1 Di che colore è la cintura di un maestro di judo? | Nera | Bianca | Gialla | Verde
652 1 In quale gioco si comprano Parco della Vittoria e Viale dei Giardini? | Monopoli | Risiko | Cluedo | Scarabeo
653 1 In quale gioco si conquista la Kamchatka? | Risiko | Monopoli | Cluedo | Forza quattro
654 1 In quale gioco si deve scoprire l’assassino, l’arma e la stanza del delitto? | Cluedo | Risiko | Taboo | Indovina chi?
655 1 Come si chiama l’idraulico con i baffi dei videogiochi Nintendo? | Mario | Sonic | Link | Kirby
656 1 Quale creatura gialla lancia scariche elettriche? | Pikachu | Charmander | Jigglypuff | Eevee
657 1 In quale videogioco si costruisce con blocchi cubici? | Minecraft | Fortnite | Tetris | The Sims
658 1 In quale videogioco cadono pezzi da incastrare in righe complete? | Tetris | Pac-Man | Pong | Arkanoid
659 1 Da che cosa scappa Pac-Man? | Fantasmi | Serpenti | Robot | Ragni
660 1 Con quante carte in mano si comincia una partita a UNO? | Sette | Cinque | Dieci | Tre
661 1 Quante facce ha un dado normale? | Sei | Otto | Quattro | Dodici
662 1 Qual è la somma delle facce opposte di un dado? | Sette | Sei | Otto | Nove
663 1 In quale sport si usano le parallele e la trave? | Ginnastica artistica | Nuoto sincronizzato | Atletica leggera | Arrampicata
664 1 Con che cosa si gioca a hockey su ghiaccio? | Un disco | Una palla | Un volano | Un anello
665 1 Di quale nazionale era capitano Diego Armando Maradona? | Argentina | Brasile | Uruguay | Spagna
666 1 Quale sport praticava Muhammad Ali? | Pugilato | Basket | Lotta libera | Karate
667 1 In quale sport è diventato famoso Michael Jordan? | Basket | Baseball | Football americano | Golf
668 1 In quale sport si sono sfidati per anni Federer, Nadal e Djokovic? | Tennis | Padel | Ping pong | Squash
669 1* Di quale squadra è stato bandiera Francesco Totti? | Roma | Lazio | Juventus | Napoli
670 1* In quale squadra italiana giocava Maradona? | Napoli | Juventus | Milan | Inter
671 1* Di che colore è la maglia del Torino? | Granata | Viola | Bianconera | Blucerchiata
672 1* In quale anno l’Italia vinse i Mondiali di calcio a Berlino? | 2006 | 1982 | 1990 | 2010
673 1* In quale anno l’Italia vinse i Mondiali in Spagna? | 1982 | 1978 | 1990 | 1970
674 1* Di che colore è la maglia della nazionale italiana di calcio? | Azzurra | Bianca | Verde | Rossa
675 1* Quale scuderia di Formula 1 ha sede a Maranello? | Ferrari | Maserati | Lamborghini | Alfa Romeo
676 1* Quale pilota di Tavullia correva con il numero 46? | Valentino Rossi | Marco Simoncelli | Max Biaggi | Loris Capirossi
677 1* In quale sport ha vinto molte medaglie Federica Pellegrini? | Nuoto | Scherma | Sci | Ginnastica
678 1* In quale sport era campione Alberto Tomba? | Sci alpino | Slittino | Bob | Sci di fondo
679 1* Quanti punti fa l’asso a briscola? | Undici | Dieci | Uno | Quattro
680 1* Quante carte ha un mazzo di carte napoletane? | 40 | 52 | 36 | 54
681 1* Con quale carta si fa il «settebello»? | Il 7 di denari | Il 7 di coppe | Il 7 di spade | Il 7 di bastoni
682 1* Su quale circuito si corre il Gran Premio vicino a Milano? | Monza | Imola | Mugello | Vallelunga
683 1o Quale riccio blu corre velocissimo nei videogiochi? | Sonic | Crash | Knuckles | Spyro
684 2* Chi segnò il rigore decisivo nella finale dei Mondiali del 2006? | Fabio Grosso | Andrea Pirlo | Alessandro Del Piero | Francesco Totti
685 2* Contro quale squadra l’Italia vinse la finale mondiale del 2006? | Francia | Germania | Argentina | Brasile
686 2* Chi colpì Materazzi con una testata nella finale del 2006? | Zinedine Zidane | Patrick Vieira | Thierry Henry | Franck Ribéry
687 2* Chi era il portiere e capitano dell’Italia campione del mondo nel 1982? | Dino Zoff | Ivano Bordon | Walter Zenga | Giovanni Galli
688 2* Chi fu il capocannoniere dei Mondiali del 1982? | Paolo Rossi | Marco Tardelli | Alessandro Altobelli | Bruno Conti
689 2* Chi fu il capocannoniere di Italia ’90? | Totò Schillaci | Roberto Baggio | Gianluca Vialli | Diego Maradona
690 2* Chi sbagliò l’ultimo rigore nella finale mondiale del 1994? | Roberto Baggio | Franco Baresi | Daniele Massaro | Roberto Donadoni
691 2* Chi era l’allenatore dell’Italia campione del mondo nel 2006? | Marcello Lippi | Giovanni Trapattoni | Roberto Donadoni | Enzo Bearzot
692 2* In quale stadio l’Italia vinse la finale degli Europei nel luglio 2021? | Wembley | San Siro | Stade de France | Olimpico di Roma
693 2* A chi è intitolato lo stadio di San Siro? | Giuseppe Meazza | Silvio Piola | Gianni Rivera | Nereo Rocco
694 2* Quale ciclista era chiamato il Pirata? | Marco Pantani | Gino Bartali | Claudio Chiappucci | Mario Cipollini
695 2* Chi era il grande rivale di Gino Bartali? | Fausto Coppi | Felice Gimondi | Francesco Moser | Learco Guerra
696 2* Quale velocista di Barletta vinse l’oro nei 200 metri a Mosca 1980? | Pietro Mennea | Livio Berruti | Marcell Jacobs | Filippo Tortu
697 2* Chi vinse l’oro olimpico nei 100 metri a Tokyo nel 2021? | Marcell Jacobs | Usain Bolt | Filippo Tortu | Fred Kerley
698 2* In quale gara Gianmarco Tamberi condivise l’oro alle Olimpiadi di Tokyo? | Salto in alto | Salto in lungo | Salto con l’asta | Salto triplo
699 2* In quale sport eccelleva Valentina Vezzali? | Scherma | Tiro con l’arco | Judo | Pattinaggio
700 2* In quale sport sono famosi i fratelli Abbagnale? | Canottaggio | Vela | Nuoto | Canoa
701 2* In quale città si sono svolte le Olimpiadi invernali del 2006? | Torino | Cortina d’Ampezzo | Milano | Trento
702 2* In quale anno si tennero le Olimpiadi a Roma? | 1960 | 1956 | 1964 | 1972
703 2* In quale città italiana si tennero i Giochi invernali del 1956? | Cortina d’Ampezzo | Madonna di Campiglio | Ponte di Legno | Bormio
704 2* In quale sport si gioca il Sei Nazioni, con anche l’Italia? | Rugby | Pallavolo | Pallanuoto | Hockey
705 2* Quale torneo di tennis si gioca al Foro Italico? | Internazionali d’Italia | Roland Garros | Wimbledon | Trofeo Bonfiglio
706 2* Quale tennista italiano vinse il Roland Garros e la Coppa Davis nel 1976? | Adriano Panatta | Nicola Pietrangeli | Corrado Barazzutti | Paolo Bertolucci
707 2* In quale regione si trova l’autodromo del Mugello? | Toscana | Emilia-Romagna | Lombardia | Umbria
708 2* Quale soprannome aveva Gigi Riva? | Rombo di tuono | Il pendolino | Il divin codino | Pinturicchio
709 2* Chi era chiamato «il Divin Codino»? | Roberto Baggio | Alessandro Del Piero | Gigi Riva | Roberto Mancini
710 2* Quale squadra vinse lo scudetto nel 1970 con Gigi Riva? | Cagliari | Torino | Verona | Bologna
711 2* Quale squadra vinse a sorpresa lo scudetto nel 1985? | Verona | Sampdoria | Como | Avellino
712 2* Con quale squadra Vialli e Mancini vinsero lo scudetto del 1991? | Sampdoria | Genoa | Juventus | Lazio
713 2* Quanto vale il tre a briscola? | 10 punti | 11 punti | 3 punti | 4 punti
714 2* Nella smorfia napoletana, quale numero è la paura? | 90 | 47 | 13 | 77
715 2* Nella smorfia napoletana, che cosa significa il 47? | Il morto | La paura | Le gambe delle donne | Il diavolo
716 2* Quanti numeri ha la tombola? | 90 | 100 | 75 | 99
717 1* Nella schedina del Totocalcio, quale segno indica il pareggio? | X | 1 | 2 | 0
718 2 In quale città si svolsero le Olimpiadi estive del 1992? | Barcellona | Atlanta | Seul | Sydney
719 2 In quale città si svolsero le Olimpiadi del 2016? | Rio de Janeiro | Londra | Pechino | Tokyo
720 2 In quale città si tennero le prime Olimpiadi moderne, nel 1896? | Atene | Parigi | Londra | Roma
721 2 Quante medaglie d’oro vinse Mark Spitz alle Olimpiadi del 1972? | Sette | Cinque | Otto | Quattro
722 2 Chi vinse otto ori nel nuoto a Pechino 2008? | Michael Phelps | Ian Thorpe | Ryan Lochte | Mark Spitz
723 2 Chi vinse quattro ori alle Olimpiadi di Berlino del 1936? | Jesse Owens | Carl Lewis | Paavo Nurmi | Bob Beamish
724 2 Quanto è lunga una maratona, circa? | 42 km | 32 km | 50 km | 21 km
725 2 Quante buche ha un percorso completo di golf? | 18 | 12 | 20 | 9
726 2 Quanti giocatori ha in campo una squadra di pallavolo? | Sei | Cinque | Sette | Otto
727 2 Quanti giocatori ha in campo una squadra di basket? | Cinque | Sei | Sette | Quattro
728 2 Quanti punti vale una meta nel rugby? | Cinque | Tre | Sette | Sei
729 2 Su quale superficie si gioca Wimbledon? | Erba | Terra rossa | Cemento | Moquette
730 2 Su quale superficie si gioca il Roland Garros? | Terra rossa | Erba | Cemento | Sintetico
731 2 In quale paese è nato il judo? | Giappone | Cina | Corea | Thailandia
732 2 In quale paese è nato il taekwondo? | Corea | Giappone | Cina | Vietnam
733 2 Quale calciatore vinse tre Mondiali con il Brasile? | Pelé | Garrincha | Zico | Ronaldo
734 2 Chi segnò il gol chiamato «la mano de Dios»? | Diego Armando Maradona | Lionel Messi | Mario Kempes | Gabriel Batistuta
735 2 Quale nazionale vinse i Mondiali di calcio del 2022? | Argentina | Francia | Brasile | Croazia
736 2 In quale squadra inglese giocò da ragazzo Cristiano Ronaldo prima del Real? | Manchester United | Liverpool | Arsenal | Manchester City
737 2 Quale pilota brasiliano fu rivale di Alain Prost? | Ayrton Senna | Nelson Piquet | Emerson Fittipaldi | Rubens Barrichello
738 2 Con quale scuderia Michael Schumacher vinse cinque titoli di fila? | Ferrari | Benetton | McLaren | Williams
739 2 Quale pezzo degli scacchi è il più potente? | La regina | La torre | L’alfiere | Il cavallo
740 2 Come si chiama la mossa degli scacchi che sposta insieme re e torre? | Arrocco | Gambetto | Forchetta | Promozione
741 2 Come si chiama la principessa che Link deve salvare nei videogiochi? | Zelda | Peach | Daisy | Samus
742 2 Quale archeologa debuttò nei videogiochi nel 1996? | Lara Croft | Jill Valentine | Samus Aran | Chun-Li
743 2 Con quale punteggio si «sballa» a blackjack? | Oltre 21 | Oltre 20 | Oltre 17 | Oltre 31
744 2 Quale combinazione del poker batte tutte le altre? | Scala reale | Poker | Full | Colore
745 2 Di che colore è lo zero della roulette? | Verde | Rosso | Nero | Bianco
746 2o Qual è la casa giapponese che produce la PlayStation? | Sony | Nintendo | Sega | Toshiba
747 2o Come si chiama la mano di poker con un tris e una coppia? | Full | Colore | Scala | Poker
748 2o Quale forma ha il rompicapo inventato dall’ungherese Ernő Rubik? | Un cubo | Una sfera | Una piramide | Un anello
749 2o In quale paese è nata la casa di videogiochi Nintendo? | Giappone | Stati Uniti | Corea del Sud | Cina
750 3* Chi segnò il 4-3 in Italia-Germania del 1970? | Gianni Rivera | Gigi Riva | Sandro Mazzola | Roberto Boninsegna
751 3* Quale saltatrice italiana vinse l’oro nel salto in alto a Mosca 1980? | Sara Simeoni | Fiona May | Antonella Di Martino | Gabriella Dorio
752 3* Chi vinse l’oro olimpico nella maratona ad Atene 2004? | Stefano Baldini | Gelindo Bordin | Alberto Cova | Orlando Pizzolato
753 3* Quale maratoneta italiano fu squalificato a Londra 1908 perché aiutato al traguardo? | Dorando Pietri | Luigi Beccali | Gelindo Bordin | Abdon Pamich
754 3* Quale pilota vinse due Mondiali con la Ferrari nel 1952 e nel 1953? | Alberto Ascari | Tazio Nuvolari | Giuseppe Farina | Lorenzo Bandini
755 3* Quale pilota motociclistico italiano vinse 15 titoli mondiali? | Giacomo Agostini | Valentino Rossi | Carlo Ubbiali | Max Biaggi
756 3* Chi allenò il Milan degli olandesi alla fine degli anni Ottanta? | Arrigo Sacchi | Fabio Capello | Nils Liedholm | Nereo Rocco
757 3* Quale squadra italiana vinse la Coppa dei Campioni nel 1964 e nel 1965? | Inter | Milan | Juventus | Fiorentina
758 3 Quale nazionale vinse i primi Mondiali di calcio, nel 1930? | Uruguay | Argentina | Brasile | Italia
759 3 In quale sport si assegna la Coppa America, nata nel 1851? | Vela | Golf | Polo | Canottaggio
760 3 In quale sport si assegna la Ryder Cup? | Golf | Tennis | Vela | Equitazione
761 3 Quale ginnasta rumena ottenne il primo 10 olimpico, nel 1976? | Nadia Comăneci | Olga Korbut | Simona Amânar | Larisa Latynina
762 3 Quale scacchista americano batté Spasskij nel 1972? | Bobby Fischer | Garri Kasparov | Paul Morphy | Anatolij Karpov
763 3 Quale computer batté Kasparov a scacchi nel 1997? | Deep Blue | AlphaGo | Watson | HAL 9000
764 3 Quante prove ha il decathlon? | Dieci | Sette | Cinque | Dodici
765 3 Quale gioco da tavolo con pietre bianche e nere è nato in Cina? | Go | Mahjong | Backgammon | Dama
766 3o In quale paese si tennero le Olimpiadi estive del 1988? | Corea del Sud | Stati Uniti | Unione Sovietica | Giappone
`, list = []; let c = -1;
  for (const r of TESTO.split('\n')) { if (r[0] === '#') c++; const m = /^(\d+) ([123])(\*?)(o?) (.+)$/.exec(r); if (!m) continue; const [q, ...a] = m[5].split(' | '); list.push({ id: +m[1], c, d: +m[2], it: m[3] ? 1 : 0, o: m[4] ? 1 : 0, q, a }); }
  return { list, by: Object.fromEntries(list.map(d => [d.id, d])), ULTIMO: 766 };
})();
