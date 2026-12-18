#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Created on Thu Oct 10 14:01:34 2024

@author: eric
"""

fic = open('meteo.txt', 'r')
fic2 = open("releves.sql", "w")
lig = fic.readlines()
for ll in lig:
    l = ll.split(" ")
    l[3] = l[3].strip()
    print(l[3])
    ch = f"INSERT INTO releves (temp, hygro, pression, qual_air) VALUES ({l[0]},{l[1]},{l[2]},{l[3]})"
    fic2.write(ch)
    fic2.write(";\n")
fic.close()
fic2.close()

