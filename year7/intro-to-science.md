---
layout: topic
title: Introduction to Science
year: 7
subject: intro
order: 1
tagline: "Lab safety, equipment and thinking like a scientist"
# This page is built from areas of mini games (see _includes/stages.html). The words for
# area 1 are in _data/year7/nature_of_science.yml, for area 2 in _data/year7/lab_safety.yml
# and for area 3 in _data/year7/equipment.yml. The vocab list below is kept for later: to
# show its cards again, add {% include vocab.html %} on its own line under the areas.
# "areas" lists the page's areas of games, in order (the same keys as in the includes
# below, and the data files' names). The Level 7 page uses it to show their stars on this
# world's card, and with two or more areas the page shows a tab for each.
areas:
  - key: y7-nature-of-science
    data: nature_of_science
  - key: y7-lab-safety
    data: lab_safety
  - key: y7-equipment
    data: equipment
scripts:
  - assets/js/stages.js
vocab:
  - term: hypothesis
    def: "A testable prediction about what will happen in an experiment, often written as an 'If... then...' statement."
  - term: variable
    def: "Anything that can change or be changed in an experiment."
  - term: independent variable
    def: "The one variable you deliberately change in an experiment."
  - term: dependent variable
    def: "The variable you measure to see the effect of the change."
  - term: controlled variable
    def: "A variable you keep the same so the test is fair."
  - term: fair test
    def: "An experiment where only one variable is changed and all others are kept the same."
  - term: observation
    def: "Information you collect using your senses or measuring instruments."
  - term: inference
    def: "An explanation or conclusion you make based on observations."
  - term: hazard
    def: "Anything that could cause harm, such as heat, sharp glass or corrosive chemicals."
  - term: beaker
    def: "A cylindrical glass container with a spout, used to hold, mix and heat liquids."
  - term: Bunsen burner
    def: "A gas burner used to heat things in the lab. A yellow safety flame shows it's on; a blue flame is much hotter."
  - term: meniscus
    def: "The curved surface of a liquid in a narrow container. Read the volume from the bottom of the curve at eye level."
  - term: accuracy
    def: "How close a measurement is to the true value."
  - term: reliable
    def: "Results are reliable when repeating the experiment gives similar results."
  - term: conclusion
    def: "A statement that answers the aim using evidence from your results."
---
{::nomarkdown}
{% include stages.html data=site.data.year7.nature_of_science area=1 key="y7-nature-of-science" %}
{% include stages.html data=site.data.year7.lab_safety area=2 key="y7-lab-safety" %}
{% include stages.html data=site.data.year7.equipment area=3 key="y7-equipment" %}
{:/}
