
if (all items missing) → for_repair
else if (any damaged) → not_roadworthy  
else if (any for_repair) → for_repair
else if (missing items > 30%) → for_repair
else if (missing items ≤ 30% + some fair) → fair
else if (any fair) → fair
else → good

example scenario:
10 good, 1 missing → good (9% missing, no issues)
5 good, 2 fair → fair (fair conditions present)
3 good, 1 for_repair → for_repair (repair needed)
2 good, 1 damaged → not_roadworthy (safety issue)
All missing → for_repair (needs attention)
7 good, 4 missing → for_repair (36% missing > 30%)