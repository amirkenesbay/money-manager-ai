package ai.moneymanager.service.account

import ai.moneymanager.domain.model.account.AccountKind
import ai.moneymanager.repository.entity.AccountEntity

private const val MIN_STEM = 4
private val WORD_SPLIT = Regex("[^a-z0-9]+")
private const val CYRILLIC = "абвгдеёжзийклмнопрстуфхцчшщъыьэюяәғқңөұүһі"
private val LATIN = listOf(
    "a", "b", "v", "g", "d", "e", "e", "zh", "z", "i", "i", "k", "l", "m", "n", "o", "p", "r", "s", "t", "u", "f", "h", "c", "ch", "sh", "sh", "", "y", "", "e", "yu", "ya",
    "a", "g", "k", "n", "o", "u", "u", "h", "i",
)
private const val KH = "kh"
private const val H = "h"

private fun latinOf(text: String): String = text.map { letter -> CYRILLIC.indexOf(letter).let { if (it < 0) letter.toString() else LATIN[it] } }.joinToString("")

private val KIND_STEMS: Map<AccountKind, Set<String>> = mapOf(
    AccountKind.DEPOSIT to setOf("depozit", "deposit", "vklad", "salym"),
    AccountKind.CREDIT to setOf("kredit", "credit"),
    AccountKind.CARD to setOf("karta", "kartochk", "card"),
)

private fun wordsOf(text: String): List<String> =
    latinOf(text.lowercase()).replace(KH, H).split(WORD_SPLIT).filter { it.isNotEmpty() }

private fun sameStem(spoken: String, known: String): Boolean {
    val common = spoken.zip(known).takeWhile { (a, b) -> a == b }.size
    return common >= minOf(MIN_STEM, spoken.length, known.length)
}

private fun kindOf(word: String): AccountKind? =
    KIND_STEMS.entries.firstOrNull { (_, stems) -> stems.any { sameStem(word, it) } }?.key

fun findSpokenAccount(accounts: List<AccountEntity>, spoken: String): AccountEntity? {
    val words = wordsOf(spoken)
    if (words.isEmpty()) return null
    val kind = words.firstNotNullOfOrNull(::kindOf)
    val names = words.filter { kindOf(it) == null }
    val matching = accounts
        .filter { account -> names.all { word -> wordsOf("${account.bank} ${account.name}").any { sameStem(word, it) } } }
        .filter { kind == null || it.kind == kind }
    return matching.firstOrNull { account -> names.isNotEmpty() && names.all { word -> wordsOf(account.name).any { sameStem(word, it) } } }
        ?: matching.firstOrNull { it.kind == AccountKind.CARD }
        ?: matching.firstOrNull()
}
