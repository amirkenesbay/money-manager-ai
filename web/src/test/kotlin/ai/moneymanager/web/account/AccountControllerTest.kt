package ai.moneymanager.web.account

import java.time.LocalDate
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete
import org.mockito.Mockito.never
import ai.moneymanager.repository.entity.AccountTransferEntity
import ai.moneymanager.domain.model.BalanceBreakdown
import ai.moneymanager.domain.model.account.AccountBalance
import ai.moneymanager.domain.model.account.AccountColor
import ai.moneymanager.domain.model.account.AccountDraft
import ai.moneymanager.domain.model.account.AccountKind
import ai.moneymanager.domain.model.account.AccountSpending
import ai.moneymanager.domain.model.account.AccountsOverview
import ai.moneymanager.domain.model.account.ReconcileDraft
import ai.moneymanager.repository.entity.AccountEntity
import ai.moneymanager.service.FinanceOperationService
import ai.moneymanager.service.GroupService
import ai.moneymanager.service.UserInfoService
import ai.moneymanager.service.account.AccountLimitService
import ai.moneymanager.service.account.AccountService
import ai.moneymanager.testing.TEST_USER_ID
import ai.moneymanager.testing.testGroup
import ai.moneymanager.testing.testUser
import ai.moneymanager.web.ApiWebLayerSetup
import ai.moneymanager.web.access.GroupAccessGuard
import ai.moneymanager.web.json
import ai.moneymanager.web.security.TestInitData
import ai.moneymanager.web.time.UserCalendar
import ai.moneymanager.web.withTelegramAuth
import org.bson.types.ObjectId
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test
import org.mockito.Mockito
import org.mockito.Mockito.`when`
import org.mockito.Mockito.verify
import org.mockito.Mockito.verifyNoInteractions
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest
import org.springframework.context.annotation.Import
import org.springframework.test.context.bean.override.mockito.MockitoBean
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import java.math.BigDecimal

private const val STRANGER_ID = 999L

@WebMvcTest(controllers = [AccountController::class])
@ApiWebLayerSetup
@Import(GroupAccessGuard::class, UserCalendar::class)
class AccountControllerTest {
    @Autowired
    private lateinit var mockMvc: MockMvc

    @MockitoBean
    private lateinit var userInfoService: UserInfoService

    @MockitoBean
    private lateinit var groupService: GroupService

    @MockitoBean
    private lateinit var accountService: AccountService

    @MockitoBean
    private lateinit var accountLimitService: AccountLimitService

    @MockitoBean
    private lateinit var financeOperationService: FinanceOperationService

    private val groupId = ObjectId()
    private val kaspi = AccountEntity(id = ObjectId(), groupId = ObjectId(), name = "Kaspi Gold", bank = "Kaspi", kind = AccountKind.CARD, color = AccountColor.RED)
    private val total = BigDecimal("120000")

    @BeforeEach
    fun givenGroup() {
        `when`(userInfoService.getOrCreate(TestInitData.profile())).thenReturn(testUser())
        `when`(groupService.getGroup(groupId)).thenReturn(testGroup(groupId))
        `when`(accountService.account(groupId, checkNotNull(kaspi.id))).thenReturn(kaspi)
        `when`(financeOperationService.calculateBalance(groupId, BigDecimal.ZERO)).thenReturn(BalanceBreakdown(BigDecimal.ZERO, total, BigDecimal.ZERO, total))
        `when`(accountService.overview(groupId, TEST_USER_ID, total))
            .thenReturn(AccountsOverview(listOf(AccountBalance(kaspi, BigDecimal("80000"))), total, BigDecimal("40000"), kaspi.id))
    }

    @Test
    fun `shows accounts with balances, the total and the last used one`() {
        mockMvc.perform(get("/api/v1/groups/$groupId/accounts").withTelegramAuth())
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.accounts[0].name").value("Kaspi Gold"))
            .andExpect(jsonPath("$.accounts[0].balance").value("80000"))
            .andExpect(jsonPath("$.unassigned").value("40000"))
            .andExpect(jsonPath("$.lastUsedAccountId").value(checkNotNull(kaspi.id).toHexString()))
    }

    @Test
    fun `creates a shared credit account with a limit`() {
        val draft = AccountDraft("Kaspi Red", "Kaspi", AccountKind.CREDIT, AccountColor.RED, null, BigDecimal("-15000"), BigDecimal("300000"))
        `when`(accountService.create(groupId, draft)).thenReturn(kaspi)

        mockMvc.perform(post("/api/v1/groups/$groupId/accounts").withTelegramAuth()
            .json("""{"name":" Kaspi Red ","bank":"Kaspi","kind":"CREDIT","color":"RED","initialBalance":-15000,"creditLimit":300000}"""))
            .andExpect(status().isCreated)
            .andExpect(jsonPath("$.total").value("120000"))
    }

    @Test
    fun `refuses an owner outside the group`() {
        mockMvc.perform(post("/api/v1/groups/$groupId/accounts").withTelegramAuth()
            .json("""{"name":"Kaspi Gold","bank":"Kaspi","kind":"CARD","color":"RED","ownerId":$STRANGER_ID}"""))
            .andExpect(status().isBadRequest)
            .andExpect(jsonPath("$.message").value("Выбери, чей это счёт."))
    }

    @Test
    fun `refuses a transfer to the same account`() {
        val id = checkNotNull(kaspi.id).toHexString()

        mockMvc.perform(post("/api/v1/groups/$groupId/accounts/transfers").withTelegramAuth()
            .json("""{"fromAccountId":"$id","toAccountId":"$id","amount":5000}"""))
            .andExpect(status().isBadRequest)
            .andExpect(jsonPath("$.message").value("Выбери два разных счёта."))
    }

    @Test
    fun `refuses a transfer of nothing`() {
        mockMvc.perform(post("/api/v1/groups/$groupId/accounts/transfers").withTelegramAuth()
            .json("""{"fromAccountId":"${ObjectId().toHexString()}","toAccountId":"${ObjectId().toHexString()}","amount":0}"""))
            .andExpect(status().isBadRequest)
        mockMvc.perform(post("/api/v1/groups/$groupId/accounts/transfers").withTelegramAuth()
            .json("""{"fromAccountId":"${ObjectId().toHexString()}","toAccountId":"${ObjectId().toHexString()}","amount":1e20}"""))
            .andExpect(status().isBadRequest)

        verifyNoInteractions(accountService)
    }

    @Test
    fun `reconciles an account with the balance the bank shows`() {
        val accountId = checkNotNull(kaspi.id)
        `when`(accountService.account(groupId, accountId)).thenReturn(kaspi)

        mockMvc.perform(post("/api/v1/groups/$groupId/accounts/$accountId/reconcile").withTelegramAuth().json("""{"actualBalance":"75000"}"""))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.accounts[0].name").value("Kaspi Gold"))

        val draft = Mockito.mockingDetails(accountService).invocations.single { it.method.name == "reconcile" }.arguments[3] as ReconcileDraft
        assertEquals(BigDecimal("75000"), draft.actualBalance)
    }

    @Test
    fun `refuses to reconcile an unknown account`() {
        mockMvc.perform(post("/api/v1/groups/$groupId/accounts/${ObjectId()}/reconcile").withTelegramAuth().json("""{"actualBalance":"1"}"""))
            .andExpect(status().isNotFound)
    }

    @Test
    fun `shows the limit and what was spent this month and the month before`() {
        val limited = kaspi.copy(monthlyLimit = BigDecimal("100000"))
        `when`(accountService.overview(groupId, TEST_USER_ID, total))
            .thenReturn(AccountsOverview(listOf(AccountBalance(limited, BigDecimal("80000"))), total, BigDecimal.ZERO, null))
        `when`(accountLimitService.spending(testGroup(groupId))).thenReturn(mapOf(checkNotNull(kaspi.id) to AccountSpending(BigDecimal("12000"), BigDecimal("45000"))))

        mockMvc.perform(get("/api/v1/groups/$groupId/accounts").withTelegramAuth())
            .andExpect(jsonPath("$.accounts[0].monthlyLimit").value("100000"))
            .andExpect(jsonPath("$.accounts[0].monthSpent").value("12000"))
            .andExpect(jsonPath("$.accounts[0].previousMonthSpent").value("45000"))
    }

    @Test
    fun `sets the monthly limit of an account`() {
        val accountId = checkNotNull(kaspi.id)
        `when`(accountLimitService.setMonthlyLimit(groupId, accountId, BigDecimal("50000"))).thenReturn(kaspi)

        mockMvc.perform(put("/api/v1/groups/$groupId/accounts/$accountId/limit").withTelegramAuth().json("""{"limit":50000}"""))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.accounts[0].name").value("Kaspi Gold"))

        verify(accountLimitService).setMonthlyLimit(groupId, accountId, BigDecimal("50000"))
    }

    @Test
    fun `clears the monthly limit with null`() {
        val accountId = checkNotNull(kaspi.id)
        `when`(accountLimitService.setMonthlyLimit(groupId, accountId, null)).thenReturn(kaspi)

        mockMvc.perform(put("/api/v1/groups/$groupId/accounts/$accountId/limit").withTelegramAuth().json("""{"limit":null}"""))
            .andExpect(status().isOk)

        verify(accountLimitService).setMonthlyLimit(groupId, accountId, null)
    }

    @Test
    fun `refuses a monthly limit of nothing, below zero or beyond the maximum`() {
        listOf("0", "-5", "1000000000001").forEach { limit ->
            mockMvc.perform(put("/api/v1/groups/$groupId/accounts/${ObjectId()}/limit").withTelegramAuth().json("""{"limit":$limit}"""))
                .andExpect(status().isBadRequest)
        }

        verifyNoInteractions(accountLimitService)
    }

    @Test
    fun `refuses an absurd or negative monthly limit sent under the response field name`() {
        listOf("-5", "1e30").forEach { limit ->
            mockMvc.perform(put("/api/v1/groups/$groupId/accounts/${ObjectId()}/limit").withTelegramAuth().json("""{"monthlyLimit":$limit}"""))
                .andExpect(status().isBadRequest)
        }

        verifyNoInteractions(accountLimitService)
    }

    @Test
    fun `refuses an account balance or credit limit beyond the maximum`() {
        listOf(
            """"kind":"CARD","initialBalance":1e30""",
            """"kind":"CARD","initialBalance":-1e30""",
            """"kind":"CREDIT","creditLimit":1e30""",
        ).forEach { amounts ->
            val body = """{"name":"Kaspi Gold","bank":"Kaspi","color":"RED",$amounts}"""
            mockMvc.perform(post("/api/v1/groups/$groupId/accounts").withTelegramAuth().json(body)).andExpect(status().isBadRequest)
            mockMvc.perform(put("/api/v1/groups/$groupId/accounts/${ObjectId()}").withTelegramAuth().json(body)).andExpect(status().isBadRequest)
        }

        verifyNoInteractions(accountService)
    }

    @Test
    fun `refuses to set the limit of an unknown account`() {
        mockMvc.perform(put("/api/v1/groups/$groupId/accounts/${ObjectId()}/limit").withTelegramAuth().json("""{"limit":1000}"""))
            .andExpect(status().isNotFound)
    }

    @Test
    fun `deletes every account of a bank`() {
        `when`(accountService.bankAccounts(groupId, "Kaspi")).thenReturn(listOf(kaspi))
        `when`(accountService.deleteBank(groupId, "Kaspi")).thenReturn(true)

        mockMvc.perform(delete("/api/v1/groups/$groupId/accounts/banks").param("name", " Kaspi ").withTelegramAuth())
            .andExpect(status().isNoContent)

        verify(accountService).deleteBank(groupId, "Kaspi")
    }

    @Test
    fun `refuses to delete a bank holding an account of another member`() {
        `when`(groupService.getGroup(groupId)).thenReturn(testGroup(groupId, members = setOf(STRANGER_ID, TEST_USER_ID)))
        `when`(accountService.bankAccounts(groupId, "Kaspi")).thenReturn(listOf(kaspi, kaspi.copy(ownerId = STRANGER_ID)))

        mockMvc.perform(delete("/api/v1/groups/$groupId/accounts/banks").param("name", "Kaspi").withTelegramAuth())
            .andExpect(status().isForbidden)
            .andExpect(jsonPath("$.message").value("Этот счёт может менять только его владелец."))

        verify(accountService, never()).deleteBank(groupId, "Kaspi")
    }

    @Test
    fun `refuses to delete an unknown bank`() {
        mockMvc.perform(delete("/api/v1/groups/$groupId/accounts/banks").param("name", "Nowhere").withTelegramAuth())
            .andExpect(status().isNotFound)
    }

    @Test
    fun `renames a bank and shows the accounts`() {
        `when`(accountService.bankAccounts(groupId, "Kaspi")).thenReturn(listOf(kaspi))
        `when`(accountService.renameBank(groupId, "Kaspi", "Kaspi Bank")).thenReturn(true)

        mockMvc.perform(patch("/api/v1/groups/$groupId/accounts/banks").withTelegramAuth().json("""{"name":"Kaspi","newName":" Kaspi Bank "}"""))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.total").value("120000"))

        verify(accountService).renameBank(groupId, "Kaspi", "Kaspi Bank")
    }

    @Test
    fun `refuses to rename a bank to nothing`() {
        mockMvc.perform(patch("/api/v1/groups/$groupId/accounts/banks").withTelegramAuth().json("""{"name":"Kaspi","newName":"  "}"""))
            .andExpect(status().isBadRequest)

        verify(accountService, never()).renameBank(groupId, "Kaspi", "")
    }

    @Test
    fun `refuses to rename a bank holding an account of another member`() {
        `when`(groupService.getGroup(groupId)).thenReturn(testGroup(groupId, members = setOf(STRANGER_ID, TEST_USER_ID)))
        `when`(accountService.bankAccounts(groupId, "Kaspi")).thenReturn(listOf(kaspi.copy(ownerId = STRANGER_ID)))

        mockMvc.perform(patch("/api/v1/groups/$groupId/accounts/banks").withTelegramAuth().json("""{"name":"Kaspi","newName":"Halyk"}"""))
            .andExpect(status().isForbidden)

        verify(accountService, never()).renameBank(groupId, "Kaspi", "Halyk")
    }

    @Test
    fun `refuses to rename an unknown bank`() {
        mockMvc.perform(patch("/api/v1/groups/$groupId/accounts/banks").withTelegramAuth().json("""{"name":"Nowhere","newName":"Halyk"}"""))
            .andExpect(status().isNotFound)
    }

    @Test
    fun `lets only its owner or the group owner change an account of another member`() {
        val accountId = checkNotNull(kaspi.id)
        `when`(groupService.getGroup(groupId)).thenReturn(testGroup(groupId, members = setOf(STRANGER_ID, TEST_USER_ID)))
        `when`(accountService.account(groupId, accountId)).thenReturn(kaspi.copy(ownerId = STRANGER_ID))

        mockMvc.perform(delete("/api/v1/groups/$groupId/accounts/$accountId").withTelegramAuth())
            .andExpect(status().isForbidden)
            .andExpect(jsonPath("$.message").value("Этот счёт может менять только его владелец."))
        mockMvc.perform(put("/api/v1/groups/$groupId/accounts/$accountId/limit").withTelegramAuth().json("""{"limit":1000}"""))
            .andExpect(status().isForbidden)

        verify(accountService, never()).delete(groupId, accountId)
        verifyNoInteractions(accountLimitService)
    }

    @Test
    fun `lets only its author or the group owner delete a transfer`() {
        val transfer = AccountTransferEntity(ObjectId(), groupId, STRANGER_ID, ObjectId(), ObjectId(), BigDecimal("500"), LocalDate.of(2026, 11, 30))
        val transferId = checkNotNull(transfer.id)
        `when`(groupService.getGroup(groupId)).thenReturn(testGroup(groupId, members = setOf(STRANGER_ID, TEST_USER_ID)))
        `when`(accountService.transfer(groupId, transferId)).thenReturn(transfer)

        mockMvc.perform(delete("/api/v1/groups/$groupId/accounts/transfers/$transferId").withTelegramAuth())
            .andExpect(status().isForbidden)
            .andExpect(jsonPath("$.message").value("Перевод может удалить только тот, кто его сделал."))

        verify(accountService, never()).deleteTransfer(groupId, transferId)
    }
}
