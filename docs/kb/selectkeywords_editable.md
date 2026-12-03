# SelectKeywords editable

**Fuente:** [KB Cloudy](https://cloudykb.blogspot.com/2017/09/selectkeywords-editable.html) -- 2017-09
**Etiquetas:** Controles

Con controls3.asp podemos crear SelectKeywords editables de manera sencilla. Se trata de inputs con listas de selección, en los cuales puedo escribir algo diferente. Son también llamados listas "blandas", en contraposición con las listas "duras" donde solo puedo seleccionar algún elemento de la lista.

Para esto creamos el control como un Textbox y en el ScriptBeforeRender incluimos el siguiente código:

```vbscript
this.Datalist = True
Set this.DatalistFolder = Folder.App.Folders("/config/keywords")
this.DatalistField = "description"
this.DatalistFormula = "type = 'MyKeywordType'"
```

---

Bajado del KB el 2026-11-13 (`fluye/docs/kb/`).
