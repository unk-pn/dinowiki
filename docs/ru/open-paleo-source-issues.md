# Замечания к английскому источнику Open Paleo

Локальная выгрузка Open Paleo **2026.12.19.2**, схема **0.4.10**. Ниже приведены 32 замечания из научно-редакторского ревью. Для части замечаний подготовлены черновики GitHub Issues. Исходные утверждения цитируются из локального релиза и могут отличаться от текущих страниц Open Paleo.

## 1. Correct the linguistic origin of the suffix in Abdarainurus

**Сущность:** `Abdarainurus`  
**Выгрузка:** `2026.12.19.2`  
**Категория:** Major

### Исходные утверждения

`genera / Abdarainurus / etymology`

> Named after Abdrant Nuru, the holotype locality in Mongolia, combined with Latin 'urus' meaning 'tail'

### Предполагаемая ошибка и степень уверенности

The export describes urus as Latin. The reported etymology identifies a Latinized Ancient Greek element and gives Abdarain Nuru as the spelling used to form the genus name.

**Confidence.** Medium-high. The published paper is the primary reference, and the accessible secondary transcription explicitly gives the Latinized Greek derivation. Verify the precise original spelling against the full etymology section before merging.

### Предлагаемое исправление на английском

From Abdarain Nuru, the spelling used in the original etymology for the Abdrant Nuru holotype locality in Mongolia, and Latinized Ancient Greek urus, meaning “tail”.

### Научные источники

- [Averianov and Lopatin (2020), original description](https://doi.org/10.1080/14772019.2020.1716402)
- [Paleofile, accessible transcription of the etymology](https://www.paleofile.com/Dinosaurs/Sauropoda/Abdarainurus.asp)

### Черновик GitHub Issue

**Title.** Correct the linguistic origin of the suffix in Abdarainurus

**Dataset and record.** Open Paleo export 2026.12.19.2. Affected record: `Abdarainurus`.

**Affected fields.**

- `genera / Abdarainurus / etymology`

**Problem.** The export describes urus as Latin. The reported etymology identifies a Latinized Ancient Greek element and gives Abdarain Nuru as the spelling used to form the genus name.

**Requested change.** Please compare the genus etymology with the original etymology section. If confirmed, identify urus as Latinized Ancient Greek and distinguish the spelling used to form the name from the current locality label.

**Suggested wording.** From Abdarain Nuru, the spelling used in the original etymology for the Abdrant Nuru holotype locality in Mongolia, and Latinized Ancient Greek urus, meaning “tail”.

**Confidence.** Medium-high. The published paper is the primary reference, and the accessible secondary transcription explicitly gives the Latinized Greek derivation. Verify the precise original spelling against the full etymology section before merging.

**References.** [Averianov and Lopatin (2020), original description](https://doi.org/10.1080/14772019.2020.1716402). [Paleofile, accessible transcription of the etymology](https://www.paleofile.com/Dinosaurs/Sauropoda/Abdarainurus.asp).

## 2. Resolve the conflicting vertebral lamina statements in Abditosaurus

**Сущность:** `Abditosaurus`  
**Выгрузка:** `2026.12.19.2`  
**Категория:** Critical

### Исходные утверждения

`genera / Abditosaurus / diagnostic_features / 016d3837da48a026f9044a293dbf115a2a3af721222e7022773ca21c9a362832`

> Anterior dorsal vertebrae with anterior centrodiapophyseal lamina not reaching centrum but intersecting centroprezygapophyseal lamina; diapophyses ventral to postzygapophyses; absence of centroprezygapophyseal lamina.

### Предполагаемая ошибка и степень уверенности

A single diagnostic item says the anterior centrodiapophyseal lamina intersects the centroprezygapophyseal lamina and also says that the centroprezygapophyseal lamina is absent. The original paper lists successive clauses with overlapping positional labels, so copying those clauses back without checking the specimens may preserve the conflict.

**Confidence.** High that the exported diagnosis is internally inconsistent. Low for assignment of the character to individual vertebrae without further examination.

### Предлагаемое исправление на английском

Anterior dorsal vertebrae have an anterior centrodiapophyseal lamina that does not reach the centrum but intersects the centroprezygapophyseal lamina in the vertebrae where that lamina is present. In the anterior and first middle dorsal vertebrae, the diapophyses lie ventral to the postzygapophyses. Specify separately which vertebrae lack the centroprezygapophyseal lamina once their positions have been verified.

### Научные источники

- [Vila et al. (2022), original diagnosis and Fig. 2](https://doi.org/10.1038/s41559-021-01651-5)
- [Vila et al., accepted manuscript, p. 6](https://zaguan.unizar.es/record/121414/files/texto_completo.pdf?version=3#page=6)

### Черновик GitHub Issue

**Title.** Resolve the conflicting vertebral lamina statements in Abditosaurus

**Dataset and record.** Open Paleo export 2026.12.19.2. Affected record: `Abditosaurus`.

**Affected fields.**

- `genera / Abditosaurus / diagnostic_features / 016d3837da48a026f9044a293dbf115a2a3af721222e7022773ca21c9a362832`

**Problem.** A single diagnostic item says the anterior centrodiapophyseal lamina intersects the centroprezygapophyseal lamina and also says that the centroprezygapophyseal lamina is absent. The original paper lists successive clauses with overlapping positional labels, so copying those clauses back without checking the specimens may preserve the conflict.

**Requested change.** Please verify the presence and absence states against Fig. 2 and the descriptive text, then split the diagnosis by vertebral position. The final sentence of the proposed wording is an editorial instruction, not a diagnosis to import.

**Suggested wording.** Anterior dorsal vertebrae have an anterior centrodiapophyseal lamina that does not reach the centrum but intersects the centroprezygapophyseal lamina in the vertebrae where that lamina is present. In the anterior and first middle dorsal vertebrae, the diapophyses lie ventral to the postzygapophyses. Specify separately which vertebrae lack the centroprezygapophyseal lamina once their positions have been verified.

**Confidence.** High that the exported diagnosis is internally inconsistent. Low for assignment of the character to individual vertebrae without further examination.

**References.** [Vila et al. (2022), original diagnosis and Fig. 2](https://doi.org/10.1038/s41559-021-01651-5). [Vila et al., accepted manuscript, p. 6](https://zaguan.unizar.es/record/121414/files/texto_completo.pdf?version=3#page=6).

## 3. Qualify the type horizon and locality in the Abelisaurus lead

**Сущность:** `Abelisaurus`  
**Выгрузка:** `2026.12.19.2`  
**Категория:** Major

### Исходные утверждения

`genera / Abelisaurus / description`

> Abelisaurus is a genus of abelisaurid theropod dinosaur named by Bonaparte and Novas in 1985. It lived during the Campanian stage of the Late Cretaceous in what is now Argentina, in the Allen Formation. Its only species is Abelisaurus comahuensis. Abelisaurus was a bipedal carnivore estimated at about 9 meters long. Aspects of its classification are disputed.

`genera / Abelisaurus / species / Abelisaurus comahuensis / location / notes`

> Where the holotype came from is unsettled. Bonaparte and Novas (1985) placed it in the lower Allen Formation at the Lago Pellegrini quarries. Heredia and Salgado (1999) reassigned the Pellegrini dinosaur beds, and Leanza and colleagues (2004) followed them, which is where the Anacleto attribution comes from. Gianechini and colleagues (2015) return the specimen to the Allen Formation and go further, reporting from local testimony that it came from the Sr. Fernandez field near Salitral Moreno rather than Pellegrini at all, while cautioning that "no witnesses are alive and no field notes were taken". Aranciaga Rolando and colleagues (2020) note a further referral to the lower member of the Allen Formation and treat the position as uncertain pending published evidence.

### Предполагаемая ошибка и степень уверенности

The lead gives the Allen Formation and a Campanian age without qualification. The locality notes report competing Allen and Anacleto assignments and an unresolved collecting site. The Anacleto attribution of other abelisaurid material in Gianechini et al. must not be transferred to the Abelisaurus holotype.

**Confidence.** High for the inconsistency of presentation. Low for determining the definitive horizon from the evidence currently summarized in the export.

### Предлагаемое исправление на английском

Open Paleo currently lists a Campanian age and the Allen Formation in present-day Argentina. The exact locality and stratigraphic position of the holotype remain uncertain. See the species locality notes for the competing assignments and their evidentiary limits.

### Научные источники

- [Gianechini et al. (2015), regional abelisaurid material and stratigraphic context](https://doi.org/10.1016/j.cretres.2014.11.009)
- [Open Paleo, Abelisaurus locality account and bibliography](https://open-paleo.org/genus/abelisaurus/)

### Черновик GitHub Issue

**Title.** Qualify the type horizon and locality in the Abelisaurus lead

**Dataset and record.** Open Paleo export 2026.12.19.2. Affected record: `Abelisaurus`.

**Affected fields.**

- `genera / Abelisaurus / description`
- `genera / Abelisaurus / species / Abelisaurus comahuensis / location / notes`

**Problem.** The lead gives the Allen Formation and a Campanian age without qualification. The locality notes report competing Allen and Anacleto assignments and an unresolved collecting site. The Anacleto attribution of other abelisaurid material in Gianechini et al. must not be transferred to the Abelisaurus holotype.

**Requested change.** Please qualify the geographic and stratigraphic sentence in the genus description and retain the alternative assignments in the locality notes. The reported testimony should stay attributed, along with the absence of surviving witnesses and field notes.

**Suggested wording.** Open Paleo currently lists a Campanian age and the Allen Formation in present-day Argentina. The exact locality and stratigraphic position of the holotype remain uncertain. See the species locality notes for the competing assignments and their evidentiary limits.

**Confidence.** High for the inconsistency of presentation. Low for determining the definitive horizon from the evidence currently summarized in the export.

**References.** [Gianechini et al. (2015), regional abelisaurid material and stratigraphic context](https://doi.org/10.1016/j.cretres.2014.11.009). [Open Paleo, Abelisaurus locality account and bibliography](https://open-paleo.org/genus/abelisaurus/).

## 4. Verify the numerator and denominator of the Acantholipan osteoderm ratio

**Сущность:** `Acantholipan`  
**Выгрузка:** `2026.12.19.2`  
**Категория:** Critical

### Исходные утверждения

`genera / Acantholipan / diagnostic_features / 246fa0aa3361de435399fe63f0567f9d458263f54a44eb4d91fe5828384e3b0c`

> Conical and slightly caudally curved lateral thoracic osteoderm with a longitudinal oval cross section (length/width ratio 1:3).

### Предполагаемая ошибка и степень уверенности

The description in Rivera-Sylva et al. labels 1:3 as length/width, while the comparison later in the paper calls it width-length and describes the spine as more elongate. The export repeats the first label without mentioning the discrepancy. “Longitudinally oval” describes the shape and orientation of the cross-section.

**Confidence.** High that the source paper labels the ratio inconsistently. Medium that width:length is intended, pending confirmation from specimen measurements or the figure.

### Предлагаемое исправление на английском

Conical lateral thoracic osteoderm with slight caudal curvature and a longitudinally oval cross-section. Once the axes have been verified, report the ratio explicitly as width:length = 1:3 if the specimen supports that reading.

### Научные источники

- [Rivera-Sylva et al. (2018), original description, Fig. 3 and discussion](https://doi.org/10.1007/s13358-018-0153-1)
- [Rivera-Sylva et al., accessible full text](https://www.semahn.chiapas.gob.mx/portal/media/paleontologia/articulos/2018/Rivera_Sylva_2018.pdf)

### Черновик GitHub Issue

**Title.** Verify the numerator and denominator of the Acantholipan osteoderm ratio

**Dataset and record.** Open Paleo export 2026.12.19.2. Affected record: `Acantholipan`.

**Affected fields.**

- `genera / Acantholipan / diagnostic_features / 246fa0aa3361de435399fe63f0567f9d458263f54a44eb4d91fe5828384e3b0c`

**Problem.** The description in Rivera-Sylva et al. labels 1:3 as length/width, while the comparison later in the paper calls it width-length and describes the spine as more elongate. The export repeats the first label without mentioning the discrepancy. “Longitudinally oval” describes the shape and orientation of the cross-section.

**Requested change.** Please verify the measurement axes before changing the number label. The first proposed sentence can stand independently while the ratio is being checked.

**Suggested wording.** Conical lateral thoracic osteoderm with slight caudal curvature and a longitudinally oval cross-section. Once the axes have been verified, report the ratio explicitly as width:length = 1:3 if the specimen supports that reading.

**Confidence.** High that the source paper labels the ratio inconsistently. Medium that width:length is intended, pending confirmation from specimen measurements or the figure.

**References.** [Rivera-Sylva et al. (2018), original description, Fig. 3 and discussion](https://doi.org/10.1007/s13358-018-0153-1). [Rivera-Sylva et al., accessible full text](https://www.semahn.chiapas.gob.mx/portal/media/paleontologia/articulos/2018/Rivera_Sylva_2018.pdf).

## 5. Specify the size, completeness and age criteria for Sue and Scotty

**Сущность:** `Tyrannosaurus`  
**Выгрузка:** `2026.12.19.2`  
**Категория:** Major

### Исходные утверждения

`genera / Tyrannosaurus / notable_specimens / ["FMNH PR2081"] / significance`

> The most complete (about 85 percent) and largest Tyrannosaurus skeleton, from the Hell Creek Formation. Histology shows it reached full size at age 19 and died at about 28, the longest estimated life of any tyrannosaur known.

`genera / Tyrannosaurus / notable_specimens / ["RSM P2523.8"] / significance`

> Reported to measure 13 meters in length. Using a mass estimation technique extrapolating from femur circumference, Scotty was estimated as the largest known Tyrannosaurus specimen at 8.87 t in body mass.

### Предполагаемая ошибка и степень уверенности

The Sue entry calls it the largest skeleton and gives an absolute longevity superlative. The Scotty entry ranks that animal largest using an estimated mass of 8.87 t. The Field Museum describes physical dimensions for Sue, whereas Persons et al. compare body mass. Those metrics can yield different rankings. The age of 28 years is an estimate.

**Confidence.** High that the comparison needs an explicit metric. Medium for completeness and longevity rankings across specimens, which depend on methods and the comparison sample.

### Предлагаемое исправление на английском

Sue (FMNH PR2081): A Tyrannosaurus skeleton from the Hell Creek Formation, about 85 percent complete as summarized in this dataset. Histological estimates place attainment of full size at 19 years and death at about 28 years. Scotty (RSM P2523.8): Reported to be about 13 m long. Its estimated body mass was 8.87 t using femoral circumference, the highest estimate among the Tyrannosaurus specimens compared by Persons et al.

### Научные источники

- [Field Museum, specimen account for Sue](https://www.fieldmuseum.org/blog/sue-t-rex?itid=lk_inline_enhanced-template)
- [Persons, Currie and Erickson, primary body-mass comparison](https://doi.org/10.1002/ar.24118)

### Черновик GitHub Issue

**Title.** Specify the size, completeness and age criteria for Sue and Scotty

**Dataset and record.** Open Paleo export 2026.12.19.2. Affected record: `Tyrannosaurus`.

**Affected fields.**

- `genera / Tyrannosaurus / notable_specimens / ["FMNH PR2081"] / significance`
- `genera / Tyrannosaurus / notable_specimens / ["RSM P2523.8"] / significance`

**Problem.** The Sue entry calls it the largest skeleton and gives an absolute longevity superlative. The Scotty entry ranks that animal largest using an estimated mass of 8.87 t. The Field Museum describes physical dimensions for Sue, whereas Persons et al. compare body mass. Those metrics can yield different rankings. The age of 28 years is an estimate.

**Requested change.** Please scope each superlative to a stated metric and comparison set. Keep Sue’s completeness and age numerical estimates attributed, and retain the published estimate and method for Scotty.

**Suggested wording.** Sue (FMNH PR2081): A Tyrannosaurus skeleton from the Hell Creek Formation, about 85 percent complete as summarized in this dataset. Histological estimates place attainment of full size at 19 years and death at about 28 years. Scotty (RSM P2523.8): Reported to be about 13 m long. Its estimated body mass was 8.87 t using femoral circumference, the highest estimate among the Tyrannosaurus specimens compared by Persons et al.

**Confidence.** High that the comparison needs an explicit metric. Medium for completeness and longevity rankings across specimens, which depend on methods and the comparison sample.

**References.** [Field Museum, specimen account for Sue](https://www.fieldmuseum.org/blog/sue-t-rex?itid=lk_inline_enhanced-template). [Persons, Currie and Erickson, primary body-mass comparison](https://doi.org/10.1002/ar.24118).

## 6. Avoid assigning MOR 1125 an exact reproductive phase at death

**Сущность:** `Tyrannosaurus`  
**Выгрузка:** `2026.12.19.2`  
**Категория:** Major

### Исходные утверждения

`genera / Tyrannosaurus / notable_specimens / ["MOR 1125"] / significance`

> From the Hell Creek Formation. Yielded medullary tissue in its femur, found only in female birds during ovulation, confirming it as a female that died during ovulation; the only Tyrannosaurus conclusively sexed. Also a source of reported soft-tissue blood vessels and collagen.

### Предполагаемая ошибка и степень уверенности

The entry moves from evidence interpreted as medullary bone to a diagnosis of death during ovulation and an absolute sexing claim. The study supports a reproductive interpretation, but does not independently establish the phase at the time of death.

**Confidence.** High that the cited results do not establish death during a specific ovulation. The interpretation of the tissue as medullary bone has supporting evidence, while the specificity of individual markers has been debated.

### Предлагаемое исправление на английском

From the Hell Creek Formation. Femoral tissue was interpreted as medullary bone, a reproductive tissue found in egg-laying birds. This interpretation supports identifying MOR 1125 as a reproductively active female. Soft-tissue structures interpreted as blood vessels and reports of collagen have also been published for this specimen.

### Научные источники

- [Schweitzer et al. (2016), reproductive tissue study](https://doi.org/10.1038/srep23099)
- [Canoville et al., evaluation of keratan sulfate as a marker](https://pmc.ncbi.nlm.nih.gov/articles/PMC8128763/)
- [Schweitzer et al., soft-tissue and cellular preservation](https://pmc.ncbi.nlm.nih.gov/articles/PMC1685849/)

### Черновик GitHub Issue

**Title.** Avoid assigning MOR 1125 an exact reproductive phase at death

**Dataset and record.** Open Paleo export 2026.12.19.2. Affected record: `Tyrannosaurus`.

**Affected fields.**

- `genera / Tyrannosaurus / notable_specimens / ["MOR 1125"] / significance`

**Problem.** The entry moves from evidence interpreted as medullary bone to a diagnosis of death during ovulation and an absolute sexing claim. The study supports a reproductive interpretation, but does not independently establish the phase at the time of death.

**Requested change.** Please make the distinction between the histological interpretation and a claim about the time of death. Consider qualifying the absolute sexing claim and retaining separate attribution for soft-tissue reports.

**Suggested wording.** From the Hell Creek Formation. Femoral tissue was interpreted as medullary bone, a reproductive tissue found in egg-laying birds. This interpretation supports identifying MOR 1125 as a reproductively active female. Soft-tissue structures interpreted as blood vessels and reports of collagen have also been published for this specimen.

**Confidence.** High that the cited results do not establish death during a specific ovulation. The interpretation of the tissue as medullary bone has supporting evidence, while the specificity of individual markers has been debated.

**References.** [Schweitzer et al. (2016), reproductive tissue study](https://doi.org/10.1038/srep23099). [Canoville et al., evaluation of keratan sulfate as a marker](https://pmc.ncbi.nlm.nih.gov/articles/PMC8128763/). [Schweitzer et al., soft-tissue and cellular preservation](https://pmc.ncbi.nlm.nih.gov/articles/PMC1685849/).

## 7. Apply ICZN Article 23.9 thresholds to the correct synonym

**Сущность:** `Tyrannosaurus`  
**Выгрузка:** `2026.12.19.2`  
**Категория:** Critical

### Исходные утверждения

`genera / Tyrannosaurus / species / Tyrannosaurus rex / synonyms / ["Manospondylus gigas","nomen oblitum"] / reason`

> Erected by Cope (1892) on two dorsal vertebrae from the Hell Creek Formation of South Dakota; treated as indeterminate by Osborn (1917). The name is technically senior to Tyrannosaurus rex but, having been used in fewer than 25 publications since 1899, is suppressed under ICZN Article 23.9 in favor of Tyrannosaurus rex (nomen protectum).

### Предполагаемая ошибка и степень уверенности

The entry assigns a fewer-than-25-publications test to the senior name Manospondylus gigas. Article 23.9.1.1 instead examines use of the senior name as valid after 1899. Under Article 23.9.1.2 the junior name must have been used as presumed valid in at least 25 works by at least 10 authors during the preceding 50 years, spanning at least 10 years.

**Confidence.** High for the reading of Article 23.9. The applicability of reversal of precedence to this particular pair requires bibliographic verification.

### Предлагаемое исправление на английском

Manospondylus gigas was published before Tyrannosaurus rex. Reversal of precedence under Article 23.9 depends on the absence of use of the senior name as valid after 1899 and on documented prevailing usage of the junior name under Article 23.9.1.2. Cite the evidence and any relevant formal treatment before stating how those criteria apply here.

### Научные источники

- [ICZN, Article 23.9 and related provisions](https://code.iczn.org/validity-of-names-and-nomenclatural-acts/article-23-principle-of-priority/)
- [ICZN, glossary entries for nomen oblitum and nomen protectum](https://code.iczn.org/glossary-2/)

### Черновик GitHub Issue

**Title.** Apply ICZN Article 23.9 thresholds to the correct synonym

**Dataset and record.** Open Paleo export 2026.12.19.2. Affected record: `Tyrannosaurus`.

**Affected fields.**

- `genera / Tyrannosaurus / species / Tyrannosaurus rex / synonyms / ["Manospondylus gigas","nomen oblitum"] / reason`

**Problem.** The entry assigns a fewer-than-25-publications test to the senior name Manospondylus gigas. Article 23.9.1.1 instead examines use of the senior name as valid after 1899. Under Article 23.9.1.2 the junior name must have been used as presumed valid in at least 25 works by at least 10 authors during the preceding 50 years, spanning at least 10 years.

**Requested change.** Please correct the rule explanation and verify the cited usage history before asserting automatic reversal of precedence or a Commission ruling.

**Suggested wording.** Manospondylus gigas was published before Tyrannosaurus rex. Reversal of precedence under Article 23.9 depends on the absence of use of the senior name as valid after 1899 and on documented prevailing usage of the junior name under Article 23.9.1.2. Cite the evidence and any relevant formal treatment before stating how those criteria apply here.

**Confidence.** High for the reading of Article 23.9. The applicability of reversal of precedence to this particular pair requires bibliographic verification.

**References.** [ICZN, Article 23.9 and related provisions](https://code.iczn.org/validity-of-names-and-nomenclatural-acts/article-23-principle-of-priority/). [ICZN, glossary entries for nomen oblitum and nomen protectum](https://code.iczn.org/glossary-2/).

## 8. Distinguish long-bone density from pachyostosis in Spinosaurus

**Сущность:** `Spinosaurus`  
**Выгрузка:** `2026.12.19.2`  
**Категория:** Major

### Исходные утверждения

`genera / Spinosaurus / diagnostic_features / 73ddd2669f2d6870eca8885c70a7ba2d4c1be115bf676aaac8bb98972290d18b`

> Long bones (femur, tibia, manual phalanges) with solid shafts lacking an open medullary cavity; bone density 30-40% greater than in other large theropods (pachyostosis).

### Предполагаемая ошибка и степень уверенности

The parenthetical identifies an increase in density and the lack of an open medullary cavity with pachyostosis alone. The 2014 paper discusses density within long bones of the studied material. A diagnosis should distinguish internal compactness from increased bone thickness and avoid broadening the comparator group without support.

**Confidence.** High for the terminology distinction and for the scope of the reported estimate. Medium for the exact comparator sample until the supporting data are checked.

### Предлагаемое исправление на английском

Ibrahim et al. (2014) described solid shafts without an open medullary cavity in the long bones they studied. They reported long-bone density 30–40% greater than in the other theropods used for comparison.

### Научные источники

- [Ibrahim et al. (2014), semiaquatic adaptations and long-bone observations](https://doi.org/10.1126/science.1258750)
- [Ibrahim et al., accepted manuscript, p. 6](https://pure.port.ac.uk/ws/portalfiles/portal/3014581/Semiaquatic_adaptations.pdf#page=6)
- [Amson et al., distinction between osteosclerosis and pachyostosis](https://pmc.ncbi.nlm.nih.gov/articles/PMC3973278/)

### Черновик GitHub Issue

**Title.** Distinguish long-bone density from pachyostosis in Spinosaurus

**Dataset and record.** Open Paleo export 2026.12.19.2. Affected record: `Spinosaurus`.

**Affected fields.**

- `genera / Spinosaurus / diagnostic_features / 73ddd2669f2d6870eca8885c70a7ba2d4c1be115bf676aaac8bb98972290d18b`

**Problem.** The parenthetical identifies an increase in density and the lack of an open medullary cavity with pachyostosis alone. The 2014 paper discusses density within long bones of the studied material. A diagnosis should distinguish internal compactness from increased bone thickness and avoid broadening the comparator group without support.

**Requested change.** Please attribute the density estimate, restrict it to the sampled long bones, and remove or define the pachyostosis label. Verify the comparison set before retaining “large”.

**Suggested wording.** Ibrahim et al. (2014) described solid shafts without an open medullary cavity in the long bones they studied. They reported long-bone density 30–40% greater than in the other theropods used for comparison.

**Confidence.** High for the terminology distinction and for the scope of the reported estimate. Medium for the exact comparator sample until the supporting data are checked.

**References.** [Ibrahim et al. (2014), semiaquatic adaptations and long-bone observations](https://doi.org/10.1126/science.1258750). [Ibrahim et al., accepted manuscript, p. 6](https://pure.port.ac.uk/ws/portalfiles/portal/3014581/Semiaquatic_adaptations.pdf#page=6). [Amson et al., distinction between osteosclerosis and pachyostosis](https://pmc.ncbi.nlm.nih.gov/articles/PMC3973278/).

## 9. Separate Maleev’s historical reconstruction from the Therizinosaurus diagnosis

**Сущность:** `Therizinosaurus`  
**Выгрузка:** `2026.12.19.2`  
**Категория:** Critical

### Исходные утверждения

`genera / Therizinosaurus / diagnostic_features / 09863df5a6087329b7688483597a0d4a41d049218574c1a46293e2ec0b587254`

> Broad, compressed body reaching 3.5-4.5m in length with 3m width

`genera / Therizinosaurus / diagnostic_features / 5d065a0b0f1ee65b9c2dbbe01da5552d246e4cbffe663fe91f92b81f3228598c`

> Ribs with T-shaped dorsal section and well-developed intercostal muscle attachment sites

`genera / Therizinosaurus / diagnostic_features / 30890c30b5d559fd6e03f4d175cb589a244a15e34a945db61131960380745b16`

> Reduced or nearly absent bony armor unlike typical sea turtles

`genera / Therizinosaurus / diagnostic_features / 4c81b3a81b41f16a44d5d74fff33851d059acaf59710405755a2bbd601331907`

> Powerful forelimbs with enlarged claws adapted for cutting aquatic vegetation

### Предполагаемая ошибка и степень уверенности

Four diagnostic fields concern reconstructed body dimensions, rib morphology, armor relative to sea turtles, and an inferred aquatic feeding adaptation. The armor comparison and vegetation-cutting function come from the historical turtle-like interpretation and should not be presented as present-day diagnostic facts. The body and rib statements require confirmed specimen attribution.

**Confidence.** High that the aquatic-vegetation and turtle-armor language belongs to a historical interpretation. The basis of the trunk measurements and the referral of the rib material require separate verification.

### Предлагаемое исправление на английском

Historical interpretation: Maleev (1954) initially interpreted the remains as those of a turtle-like reptile and suggested that the large claws may have been used to cut aquatic vegetation. Review the specimen attribution and evidence for the body proportions and ribs before retaining those characters in the diagnosis.

### Научные источники

- [Maleev (1954), original description, English translation](https://www.dinochecker.com/papers/a_new_turtle_like_reptile_from_mongolia_Maleev_1954.pdf)
- [Barsbold (2019), theropod manus and ungual morphology](https://sciencejournals.ru/view-article/?a=ObBio1904004Barsbold&j=obbio&n=4&v=80&y=2019)
- [Russian Academy of Sciences Paleontological Museum, Therizinosaurus specimen context](https://www.ras.ru/paleontological_museum/90716755-0c56-4616-9691-035e81fcce13.aspx?hidetoc=1)

### Черновик GitHub Issue

**Title.** Separate Maleev’s historical reconstruction from the Therizinosaurus diagnosis

**Dataset and record.** Open Paleo export 2026.12.19.2. Affected record: `Therizinosaurus`.

**Affected fields.**

- `genera / Therizinosaurus / diagnostic_features / 09863df5a6087329b7688483597a0d4a41d049218574c1a46293e2ec0b587254`
- `genera / Therizinosaurus / diagnostic_features / 5d065a0b0f1ee65b9c2dbbe01da5552d246e4cbffe663fe91f92b81f3228598c`
- `genera / Therizinosaurus / diagnostic_features / 30890c30b5d559fd6e03f4d175cb589a244a15e34a945db61131960380745b16`
- `genera / Therizinosaurus / diagnostic_features / 4c81b3a81b41f16a44d5d74fff33851d059acaf59710405755a2bbd601331907`

**Problem.** Four diagnostic fields concern reconstructed body dimensions, rib morphology, armor relative to sea turtles, and an inferred aquatic feeding adaptation. The armor comparison and vegetation-cutting function come from the historical turtle-like interpretation and should not be presented as present-day diagnostic facts. The body and rib statements require confirmed specimen attribution.

**Requested change.** Please move the historical interpretation to an attributed note and verify the material behind the remaining statements in this group before treating them as diagnostic. The second sentence of the proposal is a request for verification.

**Suggested wording.** Historical interpretation: Maleev (1954) initially interpreted the remains as those of a turtle-like reptile and suggested that the large claws may have been used to cut aquatic vegetation. Review the specimen attribution and evidence for the body proportions and ribs before retaining those characters in the diagnosis.

**Confidence.** High that the aquatic-vegetation and turtle-armor language belongs to a historical interpretation. The basis of the trunk measurements and the referral of the rib material require separate verification.

**References.** [Maleev (1954), original description, English translation](https://www.dinochecker.com/papers/a_new_turtle_like_reptile_from_mongolia_Maleev_1954.pdf). [Barsbold (2019), theropod manus and ungual morphology](https://sciencejournals.ru/view-article/?a=ObBio1904004Barsbold&j=obbio&n=4&v=80&y=2019). [Russian Academy of Sciences Paleontological Museum, Therizinosaurus specimen context](https://www.ras.ru/paleontological_museum/90716755-0c56-4616-9691-035e81fcce13.aspx?hidetoc=1).

## 10. Clarify the position of the rostral bone in Triceratops

**Сущность:** `Triceratops`  
**Выгрузка:** `2026.12.19.2`  
**Категория:** Major

### Исходные утверждения

`genera / Triceratops / diagnostic_features / 1b81fa54e8559a5a78d6e3a61a928c6627b38389e2efdeee843cc9f9e59d38aa`

> Edentulous premaxillae fronting an unpaired rostral bone (os rostrale) anterior to the premaxillae, forming a projecting toothless beak.

### Предполагаемая ошибка и степень уверенности

“Premaxillae fronting an unpaired rostral bone” appears to reverse the relation subsequently specified in “anterior to the premaxillae”.

**Confidence.** High. The two positional phrases in the export conflict under a natural reading, and the primary anatomical description explicitly puts the rostral anterior to the premaxillae.

### Предлагаемое исправление на английском

An unpaired rostral bone (os rostrale) lies anterior to the edentulous premaxillae. Together they form a projecting toothless beak.

### Научные источники

- [Marsh, The Skull of the Gigantic Ceratopsidae, p. 503](https://ajsonline.org/article/64261-the-skull-of-the-gigantic-ceratopsidae.pdf#page=3)
- [Paris Muséum national d’Histoire naturelle specimen, labeled skull figures](https://www.researchgate.net/publication/242181069_The_skull_of_Triceratops_in_the_palaeontology_gallery_Museum_National_d%27Histoire_Naturelle_Paris)

### Черновик GitHub Issue

**Title.** Clarify the position of the rostral bone in Triceratops

**Dataset and record.** Open Paleo export 2026.12.19.2. Affected record: `Triceratops`.

**Affected fields.**

- `genera / Triceratops / diagnostic_features / 1b81fa54e8559a5a78d6e3a61a928c6627b38389e2efdeee843cc9f9e59d38aa`

**Problem.** “Premaxillae fronting an unpaired rostral bone” appears to reverse the relation subsequently specified in “anterior to the premaxillae”.

**Requested change.** Please replace the ambiguous participle with an explicit anterior–posterior relationship. The proposal preserves the unpaired rostral and the edentulous premaxillae.

**Suggested wording.** An unpaired rostral bone (os rostrale) lies anterior to the edentulous premaxillae. Together they form a projecting toothless beak.

**Confidence.** High. The two positional phrases in the export conflict under a natural reading, and the primary anatomical description explicitly puts the rostral anterior to the premaxillae.

**References.** [Marsh, The Skull of the Gigantic Ceratopsidae, p. 503](https://ajsonline.org/article/64261-the-skull-of-the-gigantic-ceratopsidae.pdf#page=3). [Paris Muséum national d’Histoire naturelle specimen, labeled skull figures](https://www.researchgate.net/publication/242181069_The_skull_of_Triceratops_in_the_palaeontology_gallery_Museum_National_d%27Histoire_Naturelle_Paris).

## 11. Use thagomizer for the entire tail-spike array in Stegosaurus ungulatus

**Сущность:** `Stegosaurus`  
**Выгрузка:** `2026.12.19.2`  
**Категория:** Minor

### Исходные утверждения

`genera / Stegosaurus / species / Stegosaurus ungulatus / type_specimen / material`

> Partial skull, several vertebrae, an ischium, partial limbs, several dermal plates, and four tail spikes (thagomizers).

### Предполагаемая ошибка и степень уверенности

The plural parenthetical can be read as naming each of the four individual spikes a thagomizer. Museum usage applies the term collectively to the tail-spike array.

**Confidence.** High for the collective usage in museum materials. The term is informal.

### Предлагаемое исправление на английском

Partial skull, several vertebrae, an ischium, partial limbs, several dermal plates, and four tail spikes forming the thagomizer.

### Научные источники

- [American Museum of Natural History, collective use of thagomizer](https://www.amnh.org/explore/videos/dinosaurs-and-fossils/11-questions-about-stegosaurus)
- [U.S. National Park Service, Stegosaurus ungulatus tail description](https://www.npshistory.com/publications/paleontology/mesozoic-life-coloring-book-2025.pdf)

### Черновик GitHub Issue

**Title.** Use thagomizer for the entire tail-spike array in Stegosaurus ungulatus

**Dataset and record.** Open Paleo export 2026.12.19.2. Affected record: `Stegosaurus`.

**Affected fields.**

- `genera / Stegosaurus / species / Stegosaurus ungulatus / type_specimen / material`

**Problem.** The plural parenthetical can be read as naming each of the four individual spikes a thagomizer. Museum usage applies the term collectively to the tail-spike array.

**Requested change.** Please make the parenthetical collective or omit the nickname. Keep the count of four tail spikes.

**Suggested wording.** Partial skull, several vertebrae, an ischium, partial limbs, several dermal plates, and four tail spikes forming the thagomizer.

**Confidence.** High for the collective usage in museum materials. The term is informal.

**References.** [American Museum of Natural History, collective use of thagomizer](https://www.amnh.org/explore/videos/dinosaurs-and-fossils/11-questions-about-stegosaurus). [U.S. National Park Service, Stegosaurus ungulatus tail description](https://www.npshistory.com/publications/paleontology/mesozoic-life-coloring-book-2025.pdf).

## 12. Align the etymology of Adeopapposaurus with the original description

**Сущность:** `Adeopapposaurus`
**Выгрузка:** `2026.12.19.2`
**Категория:** Major

### Исходное утверждение

`genera / Adeopapposaurus / etymology`

> From Greek 'adeo' meaning 'to eat one's fill' (or 'far'), 'pappo' meaning 'grandfather' or possibly 'eating', and 'sauros' meaning 'lizard'; meaning 'far eating lizard', referring to its long neck

### Предполагаемая ошибка и степень уверенности

Martínez (2009, p. 143) gives Latin adeo (“far”) and pappo (“eating”) and spells the final element saurus. The export assigns a Greek origin to the first two elements and introduces alternative meanings absent from the published derivation.

**Confidence.** High for the author's stated derivation. The combined meaning in the genus description is consistent with the paper.

### Предлагаемое исправление на английском

Martínez (2009) derives the name from Latin adeo (“far”) and pappo (“eating”), combined with saurus (“lizard”), in reference to the animal’s long neck.

### Научный источник

- [Martínez (2009), p. 143, Etymology](https://doi.org/10.1671/039.029.0102)

### Черновик GitHub Issue

**Title.** Align the etymology of Adeopapposaurus with the original description

**Dataset and record.** Open Paleo 2026.12.19.2, `genera / Adeopapposaurus / etymology`.

**Requested change.** Attribute the derivation to Martínez (2009, p. 143), restore the stated language and meanings of adeo and pappo, and remove the unsupported alternatives.

## 13. Qualify the articulation of the Achillobator holotype

**Сущность:** `Achillobator`
**Выгрузка:** `2026.12.19.2`
**Категория:** Major

### Исходное утверждение

`genera / Achillobator / dispute / summary`

> Achillobator is most often recovered as a large-bodied dromaeosaurine, close to Utahraptor (Turner and colleagues, 2012; Cau and colleagues, 2017; Napoli and colleagues, 2021), though one analysis on the matrix of Currie and Evans recovers it as a velociraptorine (Powers and colleagues, 2020). Burnham and colleagues (2000) suspected the holotype is a chimera, but Turner and colleagues (2012) found the elements articulated and alike in preservation, and assigned them to one individual. It is placed in Dromaeosaurinae following most analyses.

### Предполагаемая ошибка и степень уверенности

Turner et al. report partial articulation based on a personal communication from Perle. They also cite matching colour and preservation. The degree of articulation matters when assessing whether the remains belong to one individual.

**Confidence.** High for the published account.

### Предлагаемое исправление на английском

Turner et al. (2012) considered assignment to one individual justified because the specimen was reportedly found in semiarticulation and the elements matched in colour and preservation.

### Научные источники

- [Turner et al. (2012), pp. 18–19](https://doi.org/10.1206/748.1)

### Черновик GitHub Issue

**Title.** Qualify the articulation of the Achillobator holotype

**Dataset and record.** Open Paleo 2026.12.19.2, `genera / Achillobator / dispute / summary`.

**Requested change.** Qualify the articulation and distinguish the reported find circumstances from the authors’ interpretation.

## 14. Identify the specimen behind the name Adamantisaurus

**Сущность:** `Adamantisaurus`
**Выгрузка:** `2026.12.19.2`
**Категория:** Major

### Исходное утверждение

`genera / Adamantisaurus / etymology`

> Named for the Adamantina Formation of Brazil, where related titanosaurs were found, combined with Greek 'sauros' meaning 'lizard'.

### Предполагаемая ошибка и степень уверенности

Santucci and Bertini explicitly link the name to the formation that yielded the specimen they describe. The reference to related titanosaurs obscures this link.

**Confidence.** High for the published account.

### Предлагаемое исправление на английском

Named for the Adamantina Formation in western São Paulo State, Brazil, from which the holotype was collected, combined with Greek sauros (“lizard”).

### Научные источники

- [Santucci & Bertini (2006), pp. 60–61, Derivation of name and Holotype](https://doi.org/10.1111/j.1475-4983.2005.00527.x)

### Черновик GitHub Issue

**Title.** Identify the specimen behind the name Adamantisaurus

**Dataset and record.** Open Paleo 2026.12.19.2, `genera / Adamantisaurus / etymology`.

**Requested change.** Restore the link between the generic name and the provenance of the holotype.

## 15. Check the gastralium count for Acrocanthosaurus OMNH 10146

**Сущность:** `Acrocanthosaurus`
**Выгрузка:** `2026.12.19.2`
**Категория:** Minor

### Исходное утверждение

`genera / Acrocanthosaurus / species / Acrocanthosaurus atokensis / type_specimen / material`

> Partial skeleton with skull-roof and braincase elements and partial left mandible, nine cervical plus dorsal and caudal vertebrae, ribs, gastralia, coracoid, pubes, ischium, and fragmentary hindlimb bones

### Предполагаемая ошибка и степень уверенности

The type inventory and the section on gastralia both record one abdominal rib. The plural may be a collective label. The original account alone cannot rule out later identifications.

**Confidence.** High for the published inventory, moderate for changing the current count.

### Предлагаемое исправление на английском

For the original inventory, replace “ribs, gastralia, coracoid” with “ribs, one gastralium, a coracoid”.

### Научные источники

- [Stovall & Langston (1950), type inventory and Gastralia](https://doi.org/10.2307/2421859)

### Черновик GitHub Issue

**Title.** Check the gastralium count for Acrocanthosaurus OMNH 10146

**Dataset and record.** Open Paleo 2026.12.19.2, `genera / Acrocanthosaurus / species / Acrocanthosaurus atokensis / type_specimen / material`.

**Requested change.** Check for subsequent additions to the inventory before specifying the count.

## 16. Identify the element associated with Acrocanthosaurus UM 20796

**Сущность:** `Acrocanthosaurus`
**Выгрузка:** `2026.12.19.2`
**Категория:** Minor

### Исходное утверждение

`genera / Acrocanthosaurus / notable_specimens / ["UM 20796"] / significance`

> A juvenile partial skeleton that established the presence of the genus in the Cloverly Formation of Wyoming in 2012. Found near the shoulder blade of a Sauroposeidon in a Bighorn Basin bonebed.

### Предполагаемая ошибка и степень уверенности

D’Emic et al. identify the adjacent element as the scapulocoracoid of Sauroposeidon proteles UM 20800. The wording “shoulder blade” omits the coracoid component.

**Confidence.** High for the published account.

### Предлагаемое исправление на английском

The bones were found next to the scapulocoracoid of Sauroposeidon proteles (UM 20800) in a Bighorn Basin bonebed.

### Научные источники

- [D’Emic et al. (2012), locality of UM 20796](https://doi.org/10.1016/j.palaeo.2012.03.003)

### Черновик GitHub Issue

**Title.** Identify the element associated with Acrocanthosaurus UM 20796

**Dataset and record.** Open Paleo 2026.12.19.2, `genera / Acrocanthosaurus / notable_specimens / ["UM 20796"] / significance`.

**Requested change.** Use the element and specimen identification given by D’Emic et al.

## 17. Reconcile the Adelolophus type horizon with locality V98173

**Сущность:** `Adelolophus`
**Выгрузка:** `2026.12.19.2`
**Категория:** Minor

### Исходное утверждение

`genera / Adelolophus / species / Adelolophus hutchisoni / type_specimen / material`

> Partial maxilla (?Upper Member).

### Предполагаемая ошибка и степень уверенности

Holroyd and Hutchison place UCMP V98173 low in the former upper member, now called the Coyote Point Member. They report surface finds, so this constrains the locality without identifying an exact bed for the maxilla. The structured location already records the lower part of Coyote Point.

**Confidence.** High for the published locality assignment, not for an exact bed.

### Предлагаемое исправление на английском

Partial maxilla from locality UCMP V98173, placed low in the Coyote Point Member (formerly the upper member) of the Wahweap Formation.

### Научные источники

- [Holroyd & Hutchison (2016), pp. 1–3](https://escholarship.org/uc/item/8p9448w7)
- [Beveridge et al. (2022), Wahweap Formation member names](https://doi.org/10.1016/j.palaeo.2022.110876)

### Черновик GitHub Issue

**Title.** Reconcile the Adelolophus type horizon with locality V98173

**Dataset and record.** Open Paleo 2026.12.19.2, `genera / Adelolophus / species / Adelolophus hutchisoni / type_specimen / material`.

**Requested change.** Distinguish the original tentative assignment from the later locality assessment.

## 18. Check the length of the Aepisaurus humerus

Open Paleo `2026.12.19.2` · Major

`genera / Aepisaurus / diagnostic_features / e7bc8a1a20b0154e43e9dbaef3907ec70caeabb51b8dea688cab64440bf8dd24`

> Humerus approaching the size of an elephant humerus in a reptile, with total length 0.090 m, width at tuberosities 0.33 m, width at middle 0.15 m, width at condyles 0.25 m.

По выгрузке длина кости составляет 9 см при ширине 33 см на уровне бугорков. Фон Хюне указывает длину 90 см. Перед обновлением выгрузки следует сверить положение десятичного знака с исходными измерениями.

**Степень уверенности.** Высокая.

**Предлагаемая редакция.** Total length 0.90 m, width at tuberosities 0.33 m, width at middle 0.15 m, width at condyles 0.25 m.

[von Huene (1929), p. 84](https://www.ramfilmfestival.it/UploadDocs/3366_vonHuene_1929a.pdf#page=97) · [Gervais (1852)](https://doi.org/10.5962/bhl.title.39473)

## 19. Clarify the meaning of bahndooiveche

Open Paleo `2026.12.19.2` · Major

`genera / Ahvaytum / species / Ahvaytum bahndooiveche / etymology`

> From Shoshone 'ban·döi·ve·che' meaning "water's young handsome man" (a regional reference to salamanders) combined with the Shoshone word for 'dinosaur'.

Авторы приводят два значения одного шошонского выражения. Для видового эпитета они выбрали значение «динозавр». В выгрузке появилось второе слово.

**Степень уверенности.** Высокая.

**Предлагаемая редакция.** From Shoshone ban·döi·ve·che, used here in the sense “dinosaur”. Another meaning, “water’s young handsome man”, refers to local salamanders.

[Lovelace et al. (2025), Ahvaytum bahndooiveche, Etymology](https://academic.oup.com/zoolinnean/article/203/1/zlae153/7942678)

## 20. Identify YPM 1930 as the holotype of Allosaurus fragilis

Open Paleo `2026.12.19.2` · Major

`genera / Allosaurus / iczn_cases / paul2010a / notes`

> Designated USNM 4734 as the neotype of Allosaurus fragilis, conserving usage (Opinion 2486, Case 3506); replaces the non-diagnostic original syntype YPM 1930.

Комиссия называет YPM 1930 голотипом. В выгрузке он назван синтипом. Номер неотипа и суть решения переданы верно.

**Степень уверенности.** Высокая.

**Предлагаемая редакция.** Opinion 2486 (Case 3506) conserved usage of Allosaurus by designating USNM 4734 as the neotype of Allosaurus fragilis in place of the non-diagnostic holotype YPM 1930.

[ICZN, Opinion 2486, Case 3506](https://www.iczn.org/cases/all-cases/case/3506)

## 21. Reconsider the junior synonym label for Antrodemus

Open Paleo `2026.12.19.2` · Major

`genera / Allosaurus / synonyms / ["Antrodemus","junior subjective"] / reason`

> Although described before Allosaurus, the type material is too poor to be diagnostic; Allosaurus is given priority and Antrodemus treated as a junior synonym.

Сама запись указывает, что Antrodemus описан раньше Allosaurus. По Кодексу из двух разновременно установленных названий младшим синонимом будет более позднее. Установление неотипа Allosaurus сохраняет употребление названия, но не меняет хронологию. Требует сверки и тип синонима в ключе.

**Степень уверенности.** Высокая.

**Предлагаемая редакция.** Antrodemus was named earlier than Allosaurus, but its type material is considered insufficient for diagnosis. The name Allosaurus remains in use.

[ICZN Glossary, junior synonym](https://code.iczn.org/glossary/) · [ICZN, Opinion 2486](https://www.iczn.org/cases/all-cases/case/3506)

## 22. Qualify the historical presplenial character of Albertosaurus

Open Paleo `2026.12.19.2` · Major

`genera / Albertosaurus / diagnostic_features / f726f44d1abc3f182d01332f4fa0f1039ed577881cf0ddc7194fc9db6709077c`

> Skull with two preorbital openings; lower jaw with a distinct presplenial

Осборн (1912) относит предполагаемую самостоятельную кость к зубной кости Albertosaurus. За границу между костями приняли меккелеву борозду. В выгрузке ранняя трактовка приведена как диагностический признак без атрибуции.

**Степень уверенности.** Высокая.

**Предлагаемая редакция.** Skull with two preorbital openings. The structure historically identified as a separate presplenial was interpreted as part of the dentary by Osborn (1912).

[Osborn (1912), Crania of Tyrannosaurus and Allosaurus, Dentary, fig. 18](https://citeseerx.ist.psu.edu/document?doi=fbb9be43efef03a9191542b18a47e73fd4ec95f1&repid=rep1&type=pdf#page=50)

## 23. Clarify the publication criteria for Natronasaurus

Open Paleo `2026.12.19.2` · Major

`genera / Alcovasaurus / species / Alcovasaurus longispinus / synonyms / ["Natronasaurus longispinus","nomen nudum"] / reason`

> Proposed by Roman Ulansky (2014) for "Stegosaurus" longispinus Gilmore, 1914 in a self-published electronic publication that was not archived by an independent organization and lacked an ISSN; the name is therefore ICZN-invalid under Article 8.5.3. Galton and Carpenter (2016) provided the valid replacement genus Alcovasaurus for the same material.

Статья 8.5.3 требует зарегистрировать работу в ZooBank и привести в ней свидетельство регистрации. В реестре указывают предполагаемый независимый архив и либо ISBN работы, либо ISSN журнала. По двум признакам из выгрузки нельзя установить нарушение этих условий.

**Степень уверенности.** Высокая для критериев. Пригодность названия требует проверки.

**Предлагаемая редакция.** Ulansky proposed Natronasaurus in an electronic work in 2014. Verify the registration evidence in that work and the archive and identifier in its ZooBank entry before drawing conclusions about availability under Article 8.5.3. Galton and Carpenter proposed Alcovasaurus in 2016.

[ICZN, Art. 8.5.3–8.5.3.2](https://code.iczn.org/criteria-of-publication/article-8-what-constitutes-published-work/)

## 24. Qualify the horizon of Aerosteon in the genus description

Open Paleo `2026.12.19.2` · Major

`genera / Aerosteon / description`

> Aerosteon is a genus of megaraptorid theropod dinosaur named by Sereno and colleagues in 2008. It lived during the Campanian stage of the Late Cretaceous in what is now Argentina, in the Anacleto Formation. Its only species is Aerosteon riocoloradensis. Aerosteon was a bipedal carnivore estimated at 6 to 10 meters long.

Серено и соавторы отнесли находку к формации Анаклето. Ибирику и соавторы указывают, что точное положение находки в интервале от верхнего коньяка до нижнего кампана неясно. В примечании к местонахождению вида эта оговорка есть, в описании рода она пропущена.

**Степень уверенности.** Высокая.

**Предлагаемая редакция.** The type specimen comes from the Late Cretaceous of Mendoza, Argentina. Its precise horizon is uncertain. Proposed units include the Plottier and Anacleto formations.

[Sereno et al. (2008), Type locality and horizon](https://doi.org/10.1371/journal.pone.0003303) · [Porfiri et al. (2018)](https://doi.org/10.1016/j.cretres.2018.03.014) · [Ibiricu et al. (2025), fig. 6](https://doi.org/10.1038/s41467-025-63793-5)

## 25. Check the year Agilisaurus was named

Open Paleo `2026.12.19.2` · Major

`genera / Agilisaurus / description`

> Agilisaurus (meaning "agile lizard") is a genus of neornithischian dinosaur named by Peng in 1992. It lived during the Bajocian to Oxfordian stages of the Middle Jurassic and the Late Jurassic in what is now China, in the Shaximiao Formation. Its only species is Agilisaurus louderbacki. It was described from a nearly complete skeleton lacking only portions of the left forelimb and left hindlimb. Agilisaurus was a bipedal herbivore estimated at 1.2 to 1.7 meters long.

В статье 1992 года Пэн ссылается на своё краткое описание 1990 года и датирует оба названия 1990 годом. До изменения дат в структурированных записях следует сверить первую публикацию.

**Степень уверенности.** Высокая для дат, указанных Пэном.

**Предлагаемая редакция.** Peng published a brief account of Agilisaurus in 1990 and a fuller description in 1992.

[Peng (1992), pp. 1–2 and 16 of the Smithsonian translation](https://naturalhistory.si.edu/sites/default/files/media/translated_publications/Peng_92.pdf) · [Vertebrata PalAsiatica 30, 39](https://ivpp.cas.cn/cbw/gjzdwxb/xbwzxz/200812/P020100311378792424394.pdf)

## 26. Distinguish the age of the Albertavenator material from the range of its formation

Open Paleo `2026.12.19.2` · Major

`genera / Albertavenator / description`

> Albertavenator (meaning "Alberta hunter") is a genus of troodontine theropod dinosaur named by Evans and colleagues in 2017. It lived during the Campanian to Maastrichtian stages of the Late Cretaceous in what is now Canada, in the Horseshoe Canyon Formation. Its only species is Albertavenator curriei. It was described from an incomplete left frontal lacking the postorbital process. Albertavenator was a bipedal carnivore estimated at about 2.5 meters long. Aspects of its classification are disputed.

Авторы первоописания и Ривера-Сильва с соавторами относят находку к маастрихту. Для подтверждения присутствия рода в кампане нужна ссылка на датированный материал. Следует сверить и поле genera / Albertavenator / species / Albertavenator curriei / period / stage.

**Степень уверенности.** Средняя. Более ранние находки возможны.

**Предлагаемая редакция.** The type specimen is from Maastrichtian deposits of the Horseshoe Canyon Formation in Alberta, Canada.

[Evans et al. (2017)](https://doi.org/10.1139/cjes-2017-0034) · [Rivera-Sylva et al. (2026), fig. 1](https://www.mdpi.com/1424-2818/18/1/38)

## 27. Qualify the age of the Alocodon type locality

Open Paleo `2026.12.19.2` · Major

`genera / Alocodon / description`

> Alocodon (meaning "furrow tooth") is a genus of ornithischian dinosaur of uncertain placement, now considered a nomen dubium, named by Thulborn in 1973. It lived during the Callovian to Oxfordian stages of the Middle Jurassic and the Late Jurassic in what is now Portugal, in the Cabaços Formation. Its only species is Alocodon kuehnei. It was described from a single cheek-tooth crown from the Upper Callovian marls. Alocodon was a bipedal herbivore. Aspects of its classification are disputed.

`genera / Alocodon / species / Alocodon kuehnei / type_specimen / material`

> A single cheek-tooth crown from the Upper Callovian marls.

Согласно примечанию к местонахождению, Тулборн предполагал келловейский возраст отложений. Матеуш и Милан относят находку к оксфорду. Описание и сведения о типовом материале без оговорок указывают верхний келловейский подъярус.

**Степень уверенности.** Высокая для расхождения. Точный возраст не установлен.

**Предлагаемая редакция.** A single cheek-tooth crown from Pedrógão. Thulborn suggested a Callovian age for the horizon. Mateus and Milàn assigned it to the Oxfordian.

[Mateus & Milàn, table of Portuguese dinosaur occurrences](https://docentes.fct.unl.pt/sites/default/files/omateus/files/mateus__milan_2010_-_diverse_l_j_ichnofauna_from_lourinha_fm_portugal.pdf#page=10) · [DOI](https://doi.org/10.1111/j.1502-3931.2009.00190.x)

## 28. Qualify the attribution of the Agrosaurus material to MacGillivray

Open Paleo `2026.12.19.2` · Major

`genera / Agrosaurus / species / Agrosaurus macgillivrayi / etymology`

> Honors John MacGillivray, Scottish naturalist on HMS Fly, who collected the material attributed to the species.

Имя Макгилливрея указано на этикетке. Отсутствие ранних записей и вероятное происхождение материала из Великобритании оставляют открытым вопрос о том, кто собрал образец.

**Степень уверенности.** Средняя.

**Предлагаемая редакция.** Named for John MacGillivray, the Scottish naturalist aboard HMS Fly whose name appears on the specimen label. His role as collector is uncertain.

[Vickers-Rich et al. (1999), BMNH 49984](https://museum.wa.gov.au/sites/default/files/15.%20Vickers-Rich%2C%20Rich%2C%20McNamara%2C%20Milner.pdf)

## 29. Verify the side of the scapulocoracoid in USNM 15560

Open Paleo `2026.12.19.2` · Major

`genera / Alamosaurus / notable_specimens / ["USNM 15560"] / significance`

> A partial postcranial skeleton from the lower North Horn Formation of Utah preserving caudals 1-30, both sternals, the right scapulocoracoid, forelimb, both ischia and an osteoderm, nearly all of it absent from the scapula-only holotype. Paul (2025) made it the holotype of a separate genus.

Гилмор описывает левую лопатку и коракоид, лежавшие справа от позвоночного столба. Пол указывает правую сторону. Для решения вопроса нужна сверка с экземпляром в Смитсоновском институте.

**Степень уверенности.** Высокая для расхождения. Сторона не установлена.

**Предлагаемая редакция.** A scapula and coracoid (left according to Gilmore, 1946, right according to Paul, 2025).

[Gilmore (1946), p. 30](https://pubs.usgs.gov/pp/0210a/report.pdf#page=47) · [Paul (2025), p. 216](https://dinodata.de/bibliothek/pdf_s/2025/156-Article%20Text-402-1-10-20251007.pdf#page=16)

## 30. Check the inventory of Alectrosaurus lectotype AMNH FARB 6554

Open Paleo `2026.12.19.2` · Minor

`genera / Alectrosaurus / species / Alectrosaurus olseni / type_specimen / material`

> A virtually complete right hind limb comprising femur, tibia, fibula, astragalus, calcaneum and pes, with two manual unguals of questionable affinity cataloged under the same number and retained only provisionally.

Карр перечисляет под тем же номером часть таза и задние конечности. В выгрузке указаны только правая задняя конечность и когтевые фаланги кисти. При уточнении перечня важно сохранить оговорку о принадлежности этих фаланг.

**Степень уверенности.** Высокая.

**Предлагаемая редакция.** Carr (2023) also lists partial pelvic material and elements of both hind limbs under AMNH FARB 6554.

[Carr (2023), Lectotype, p. 3](https://doi.org/10.1080/02724634.2023.2199817) · [PDF, fig. 1](https://dinodata.de/bibliothek/pdf_a/2023/alectrosaurus_olseni_carr_2023.pdf#page=4)

## 31. Restore the shoulder element in the etymology of Adynomosaurus

Open Paleo `2026.12.19.2` · Major

`genera / Adynomosaurus / etymology`

> From Greek 'adynamos' meaning 'weak' or 'powerless' and 'sauros' meaning 'lizard', referring to its underdeveloped shoulder musculature.

Авторы перечисляют три греческих корня и связывают название с формой лопатки. В выгрузке пропущен корень со значением «плечо», а вместо формы кости указана предполагаемая особенность мускулатуры.

**Степень уверенности.** Высокая.

**Предлагаемая редакция.** Derived from Greek words for “weak”, “shoulder” and “lizard”, referring to the limited expansion of the scapular blade.

[Prieto-Márquez et al. (2019), Systematic palaeontology, Etymology](https://www.sciencedirect.com/science/article/pii/S0195667118303227)

## 32. Distinguish the published derivation of Aepyornithomimus from its Greek roots

Open Paleo `2026.12.19.2` · Minor

`genera / Aepyornithomimus / etymology`

> Named after Aepyornis (the extinct elephant bird) combined with Greek 'mimos' meaning 'mimic'; meaning 'Aepyornis mimic'

Авторы указывают латинский элемент -mimus и сравнивают строение стоп двух животных. В выгрузке приведён греческий этимон. Обе трактовки совместимы, но авторское объяснение стоит выделить.

**Степень уверенности.** Высокая.

**Предлагаемая редакция.** The name refers to the similarity of the foot to that of Aepyornis. The authors glossed Latin -mimus as “like”.

[Chinzorig et al. (2017), Etymology](https://www.nature.com/articles/s41598-017-05272-6)
