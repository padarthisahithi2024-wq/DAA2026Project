
// ============================================
// SMART DELIVERY BAG OPTIMIZER
// Four Algorithms for the 0/1 Knapsack Problem
// ============================================

let packages = [];
let capacity = 10;
let results = {};
let currentAlgorithm = "brute";

const COMBINATIONS_PER_PAGE = 50;
let currentCombinationPage = 1;
let totalCombinations = 0;
let validCombinationCount = 0;


// ============================================
// LOAD EXAMPLE
// ============================================

function loadExample() {
    document.getElementById("capacity").value = 10;

    document.getElementById("packages").value =
        "Laptop, 5, 100\n" +
        "Books, 4, 90\n" +
        "Food, 3, 70\n" +
        "Clothes, 2, 40";

    document.getElementById("error").textContent = "";

    runAllAlgorithms();
}


// ============================================
// VALIDATE INPUT
// ============================================

function validateInput() {
    const capacityInput = document.getElementById("capacity").value;
    const packageInput = document.getElementById("packages").value;

    capacity = Number(capacityInput);

    if (
        capacityInput.trim() === "" ||
        !Number.isInteger(capacity) ||
        capacity < 1 ||
        capacity > 5000
    ) {
        throw new Error("Capacity must be an integer between 1 and 5000.");
    }

    if (!packageInput.trim()) {
        throw new Error("Please enter at least one package.");
    }

    const lines = packageInput
        .split("\n")
        .map(line => line.trim())
        .filter(line => line.length > 0);

    if (lines.length > 20) {
        throw new Error("Maximum 20 packages are allowed.");
    }

    packages = lines.map((line, index) => {
        const parts = line.split(",").map(part => part.trim());

        if (parts.length !== 3) {
            throw new Error(
                `Invalid format on line ${index + 1}. Use: Name, Weight, Value`
            );
        }

        const name = parts[0];
        const weight = Number(parts[1]);
        const value = Number(parts[2]);

        if (!name) {
            throw new Error(`Package name is missing on line ${index + 1}.`);
        }

        if (
            parts[1] === "" ||
            !Number.isInteger(weight) ||
            weight <= 0
        ) {
            throw new Error(
                `Weight must be a positive integer on line ${index + 1}.`
            );
        }

        if (
            parts[2] === "" ||
            !Number.isInteger(value) ||
            value < 0
        ) {
            throw new Error(
                `Value must be a non-negative integer on line ${index + 1}.`
            );
        }

        return {
            name,
            weight,
            value,
            index
        };
    });
}


// ============================================
// COMMON RESULT FUNCTION
// ============================================

function makeResult(selected, operations, steps, extra = {}) {
    const totalWeight = selected.reduce(
        (sum, index) => sum + packages[index].weight,
        0
    );

    const totalValue = selected.reduce(
        (sum, index) => sum + packages[index].value,
        0
    );

    return {
        selected,
        totalWeight,
        totalValue,
        operations,
        steps,
        ...extra
    };
}


// ============================================
// 1. BRUTE FORCE ALGORITHM
// ============================================

function bruteForce() {
    let bestValue = 0;
    let bestSelection = [];
    let operations = 0;
    let validCount = 0;

    const steps = [];
    let currentSelection = [];

    function explore(index, currentWeight, currentValue) {
        if (index === packages.length) {
            operations++;

            if (currentWeight <= capacity) {
                validCount++;

                if (currentValue > bestValue) {
                    bestValue = currentValue;
                    bestSelection = [...currentSelection];

                    if (steps.length < 15) {
                        steps.push(
                            `New best solution found: ${currentSelection.length} package(s), weight ${currentWeight} kg, value ${currentValue}.`
                        );
                    }
                }
            }

            return;
        }

        // Choice 1: Exclude the current package
        explore(index + 1, currentWeight, currentValue);

        // Choice 2: Include the current package
        currentSelection.push(index);

        explore(
            index + 1,
            currentWeight + packages[index].weight,
            currentValue + packages[index].value
        );

        currentSelection.pop();
    }

    steps.push(
        "Brute Force checks every possible selection of packages."
    );

    explore(0, 0, 0);

    steps.push(
        `Total combinations checked: ${operations}.`
    );

    steps.push(
        `Valid combinations found: ${validCount}.`
    );

    steps.push(
        `Best solution: value ${bestValue}, weight ${bestSelection.reduce((sum, i) => sum + packages[i].weight, 0)} kg.`
    );

    return makeResult(bestSelection, operations, steps, {
        validCombinations: validCount,
        optimal: true
    });
}


// ============================================
// 2. GREEDY ALGORITHM
// ============================================

function greedy() {
    const sortedPackages = packages
        .map((item, index) => ({
            ...item,
            originalIndex: index,
            ratio: item.value / item.weight
        }))
        .sort((a, b) => {
            if (b.ratio !== a.ratio) {
                return b.ratio - a.ratio;
            }

            return a.originalIndex - b.originalIndex;
        });

    let currentWeight = 0;
    const selected = [];
    const steps = [];

    steps.push(
        "Greedy calculates the value-to-weight ratio of each package."
    );

    steps.push(
        "It considers packages from the highest ratio to the lowest ratio."
    );

    sortedPackages.forEach((item, position) => {
        const ratio = item.ratio.toFixed(2);

        if (currentWeight + item.weight <= capacity) {
            selected.push(item.originalIndex);
            currentWeight += item.weight;

            steps.push(
                `${position + 1}. ${item.name}: ratio ${ratio}. ACCEPTED. Remaining capacity: ${capacity - currentWeight} kg.`
            );
        } else {
            steps.push(
                `${position + 1}. ${item.name}: ratio ${ratio}. REJECTED because it exceeds the remaining capacity.`
            );
        }
    });

    steps.push(
        "Greedy finishes after considering all packages."
    );

    return makeResult(
        selected,
        packages.length,
        steps,
        {
            optimal: false
        }
    );
}


// ============================================
// 3. DYNAMIC PROGRAMMING ALGORITHM
// ============================================

function dynamicProgramming() {
    const n = packages.length;

    // Create a DP table
    const dp = Array.from(
        { length: n + 1 },
        () => new Array(capacity + 1).fill(0)
    );

    let operations = 0;
    const steps = [];

    steps.push(
        "Dynamic Programming builds a table of maximum values."
    );

    steps.push(
        "Each row represents packages considered, and each column represents bag capacity."
    );

    // Fill the table
    for (let i = 1; i <= n; i++) {
        const item = packages[i - 1];

        for (let w = 0; w <= capacity; w++) {
            operations++;

            if (item.weight <= w) {
                const includeValue =
                    item.value + dp[i - 1][w - item.weight];

                const excludeValue = dp[i - 1][w];

                dp[i][w] = Math.max(
                    includeValue,
                    excludeValue
                );
            } else {
                dp[i][w] = dp[i - 1][w];
            }
        }
    }

    steps.push(
        `DP table completed with ${operations} cell calculations.`
    );

    // Reconstruct selected packages
    let remainingCapacity = capacity;
    const selected = [];

    for (let i = n; i > 0; i--) {
        if (
            dp[i][remainingCapacity] !==
            dp[i - 1][remainingCapacity]
        ) {
            selected.push(i - 1);
            remainingCapacity -= packages[i - 1].weight;
        }
    }

    selected.reverse();

    steps.push(
        `The maximum value found is ${dp[n][capacity]}.`
    );

    steps.push(
        `Backtracking through the DP table identifies ${selected.length} selected package(s).`
    );

    return makeResult(
        selected,
        operations,
        steps,
        {
            optimal: true,
            dpTable: dp
        }
    );
}


// ============================================
// 4. BACKTRACKING ALGORITHM
// ============================================

function backtracking() {
    let bestValue = 0;
    let bestSelection = [];

    let operations = 0;
    let prunedBranches = 0;

    const steps = [];
    const selected = [];

    steps.push(
        "Backtracking explores package selections using include and exclude choices."
    );

    steps.push(
        "If the current weight exceeds capacity, that branch is stopped."
    );

    function explore(index, currentWeight, currentValue) {
        operations++;

        if (currentWeight > capacity) {
            prunedBranches++;

            if (steps.length < 30) {
                steps.push(
                    `PRUNED: Current weight ${currentWeight} kg exceeds capacity ${capacity} kg.`
                );
            }

            return;
        }

        if (index === packages.length) {
            if (currentValue > bestValue) {
                bestValue = currentValue;
                bestSelection = [...selected];

                if (steps.length < 30) {
                    steps.push(
                        `New best solution: weight ${currentWeight} kg, value ${currentValue}.`
                    );
                }
            }

            return;
        }

        // Include package
        selected.push(index);

        explore(
            index + 1,
            currentWeight + packages[index].weight,
            currentValue + packages[index].value
        );

        selected.pop();

        // Exclude package
        explore(
            index + 1,
            currentWeight,
            currentValue
        );
    }

    explore(0, 0, 0);

    steps.push(
        `Total states visited: ${operations}.`
    );

    steps.push(
        `Branches pruned: ${prunedBranches}.`
    );

    steps.push(
        `Best value found: ${bestValue}.`
    );

    return makeResult(
        bestSelection,
        operations,
        steps,
        {
            optimal: true,
            prunedBranches
        }
    );
}


// ============================================
// RUN ALL FOUR ALGORITHMS
// ============================================

function runAllAlgorithms() {
    const errorElement = document.getElementById("error");

    errorElement.textContent = "";

    try {
        validateInput();

        results = {};

        results.brute = bruteForce();
        results.greedy = greedy();
        results.dp = dynamicProgramming();
        results.backtracking = backtracking();

        totalCombinations = Math.pow(2, packages.length);
        validCombinationCount = results.brute.validCombinations;

        currentCombinationPage = 1;

        renderCombinationSummary();
        renderCombinationPage();
        renderComparison();

        showAlgorithm(currentAlgorithm);

        document.getElementById("combinations-section")
            .scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

    } catch (error) {
        errorElement.textContent = error.message;
    }
}


// ============================================
// ESCAPE HTML FOR SAFE DISPLAY
// ============================================

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => {
        const replacements = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return replacements[character];
    });
}


// ============================================
// DISPLAY COMBINATION SUMMARY
// ============================================

function renderCombinationSummary() {
    document.getElementById("total-combinations").textContent =
        totalCombinations.toLocaleString();

    document.getElementById("valid-combinations").textContent =
        validCombinationCount.toLocaleString();

    document.getElementById("invalid-combinations").textContent =
        (totalCombinations - validCombinationCount).toLocaleString();
}


// ============================================
// GENERATE ONE COMBINATION USING ITS NUMBER
// ============================================

function getCombination(mask) {
    const selectedNames = [];

    let weight = 0;
    let value = 0;

    for (let i = 0; i < packages.length; i++) {
        // Arithmetic bit check avoids JavaScript 32-bit bitwise limits
        const isSelected =
            Math.floor(mask / Math.pow(2, i)) % 2 === 1;

        if (isSelected) {
            selectedNames.push(packages[i].name);
            weight += packages[i].weight;
            value += packages[i].value;
        }
    }

    return {
        selectedNames,
        weight,
        value,
        valid: weight <= capacity
    };
}


// ============================================
// DISPLAY COMBINATION PAGE
// ============================================

function renderCombinationPage() {
    const tbody = document.getElementById("combinations-body");

    const totalPages = Math.ceil(
        totalCombinations / COMBINATIONS_PER_PAGE
    );

    const start = (currentCombinationPage - 1) *
        COMBINATIONS_PER_PAGE;

    const end = Math.min(
        start + COMBINATIONS_PER_PAGE,
        totalCombinations
    );

    let html = "";

    for (let mask = start; mask < end; mask++) {
        const combination = getCombination(mask);

        const names = combination.selectedNames.length
            ? combination.selectedNames.map(escapeHTML).join(", ")
            : "No packages selected";

        const status = combination.valid
            ? '<span class="status-valid">Valid</span>'
            : '<span class="status-invalid">Over Capacity</span>';

        html += `
            <tr>
                <td>${mask + 1}</td>
                <td>${names}</td>
                <td>${combination.weight} kg</td>
                <td>${combination.value}</td>
                <td>${status}</td>
            </tr>
        `;
    }

    tbody.innerHTML = html;

    document.getElementById("page-info").textContent =
        `Page ${currentCombinationPage} of ${totalPages}`;

    document.getElementById("previous-page").disabled =
        currentCombinationPage <= 1;

    document.getElementById("next-page").disabled =
        currentCombinationPage >= totalPages;
}


// ============================================
// CHANGE COMBINATION PAGE
// ============================================

function changeCombinationPage(direction) {
    const totalPages = Math.ceil(
        totalCombinations / COMBINATIONS_PER_PAGE
    );

    currentCombinationPage += direction;

    if (currentCombinationPage < 1) {
        currentCombinationPage = 1;
    }

    if (currentCombinationPage > totalPages) {
        currentCombinationPage = totalPages;
    }

    renderCombinationPage();
}


// ============================================
// DISPLAY ALGORITHM RESULT
// ============================================

function showAlgorithm(name) {
    if (!results[name]) {
        currentAlgorithm = name;
        return;
    }

    currentAlgorithm = name;

    const result = results[name];

    const descriptions = {
        brute: {
            title: "Brute Force Algorithm",
            description:
                "Brute Force checks every possible package combination. It compares their weights and values, then selects the valid combination with the highest value.",
            complexity: "O(n × 2ⁿ)"
        },

        greedy: {
            title: "Greedy Algorithm",
            description:
                "Greedy calculates each package's value-to-weight ratio. It selects packages in descending ratio order whenever they fit in the remaining capacity. It is fast but does not always produce the optimal answer.",
            complexity: "O(n log n)"
        },

        dp: {
            title: "Dynamic Programming Algorithm",
            description:
                "Dynamic Programming creates a table of maximum possible values. For each package and capacity, it decides whether including or excluding that package gives a better result.",
            complexity: "O(n × W)"
        },

        backtracking: {
            title: "Backtracking Algorithm",
            description:
                "Backtracking explores include and exclude choices. Whenever a branch exceeds the bag capacity, it stops exploring that branch and goes back to try another possibility.",
            complexity: "O(2ⁿ) worst case"
        }
    };

    const info = descriptions[name];

    const selectedNames = result.selected.length
        ? result.selected.map(index => escapeHTML(packages[index].name)).join(", ")
        : "No packages selected";

    const stepsHTML = result.steps.map((step, index) => `
        <li>
            <strong>Step ${index + 1}:</strong>
            ${escapeHTML(step)}
        </li>
    `).join("");

    const selectedPackageRows = result.selected.map(index => {
        const item = packages[index];

        return `
            <tr>
                <td>${escapeHTML(item.name)}</td>
                <td>${item.weight} kg</td>
                <td>${item.value}</td>
            </tr>
        `;
    }).join("");

    const optimalText = result.optimal
        ? "Yes"
        : "Not guaranteed";

    let dpHTML = "";

    if (name === "dp") {
        dpHTML = renderDPTable(result.dpTable);
    }

    document.getElementById("result").innerHTML = `
        <div class="algorithm-result">

            <h2>${info.title}</h2>

            <p>${info.description}</p>

            <div class="result-grid">
                <div class="result-card">
                    <h3>Total Weight</h3>
                    <p>${result.totalWeight} kg</p>
                </div>

                <div class="result-card">
                    <h3>Total Value</h3>
                    <p>${result.totalValue}</p>
                </div>

                <div class="result-card">
                    <h3>Operations / States</h3>
                    <p>${result.operations.toLocaleString()}</p>
                </div>
            </div>

            <h3>📦 Selected Packages</h3>

            <p>${selectedNames}</p>

            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Package</th>
                            <th>Weight</th>
                            <th>Value</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${selectedPackageRows || `
                            <tr>
                                <td colspan="3">No packages selected.</td>
                            </tr>
                        `}
                    </tbody>
                </table>
            </div>

            <h3>📝 How This Algorithm Works</h3>

            <ol class="algorithm-steps">
                ${stepsHTML}
            </ol>

            <h3>⏱ Time Complexity</h3>
            <p>${info.complexity}</p>

            <h3>⭐ Always Finds the Optimal Solution?</h3>
            <p>${optimalText}</p>

            ${dpHTML}

        </div>
    `;

    document.querySelectorAll(".tab-btn").forEach(button => {
        button.classList.remove("active");
    });

    const tabButtons = document.querySelectorAll(".tab-btn");

    const tabIndex = {
        brute: 0,
        greedy: 1,
        dp: 2,
        backtracking: 3
    };

    if (tabButtons[tabIndex[name]]) {
        tabButtons[tabIndex[name]].classList.add("active");
    }
}


// ============================================
// DISPLAY DYNAMIC PROGRAMMING TABLE
// ============================================

function renderDPTable(dp) {
    if (!dp) {
        return "";
    }

    const displayColumns = [];

    const visibleLimit = Math.min(capacity, 20);

    for (let w = 0; w <= visibleLimit; w++) {
        displayColumns.push(w);
    }

    if (
        capacity > visibleLimit &&
        !displayColumns.includes(capacity)
    ) {
        displayColumns.push(capacity);
    }

    let html = `
        <div class="dp-section">
            <h3>📋 Dynamic Programming Table</h3>

            <p>
                Each cell represents the maximum value possible
                for the packages considered and the capacity shown.
            </p>

            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Packages / Capacity</th>
                            ${displayColumns.map(w => `<th>${w}</th>`).join("")}
                        </tr>
                    </thead>
                    <tbody>
    `;

    for (let i = 0; i < dp.length; i++) {
        const rowLabel = i === 0
            ? "No packages"
            : `First ${i} packages`;

        html += `
            <tr>
                <th>${rowLabel}</th>
                ${displayColumns.map(w => `
                    <td>${dp[i][w]}</td>
                `).join("")}
            </tr>
        `;
    }

    html += `
                    </tbody>
                </table>
            </div>

            ${capacity > visibleLimit ? `
                <p class="info-text">
                    To keep the table readable, the first 21 capacity
                    columns and the final capacity column are displayed.
                    The algorithm calculates all capacity columns.
                </p>
            ` : ""}
        </div>
    `;

    return html;
}


// ============================================
// COMPARE ALL FOUR ALGORITHMS
// ============================================

function renderComparison() {
    const tbody = document.getElementById("comparison-body");

    const algorithmNames = [
        ["brute", "Brute Force"],
        ["greedy", "Greedy"],
        ["dp", "Dynamic Programming"],
        ["backtracking", "Backtracking"]
    ];

    let html = "";

    algorithmNames.forEach(([key, name]) => {
        const result = results[key];

        const selectedNames = result.selected.length
            ? result.selected
                .map(index => escapeHTML(packages[index].name))
                .join(", ")
            : "None";

        html += `
            <tr>
                <td>${name}</td>
                <td>${selectedNames}</td>
                <td>${result.totalWeight} kg</td>
                <td>${result.totalValue}</td>
                <td>${result.operations.toLocaleString()}</td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
}


// ============================================
// LOAD EXAMPLE WHEN PAGE OPENS
// ============================================

document.addEventListener("DOMContentLoaded", function () {
    loadExample();
});
