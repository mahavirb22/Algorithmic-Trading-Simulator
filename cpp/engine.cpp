#include "rb_tree.h"

#include <algorithm>
#include <chrono>
#include <cmath>
#include <iostream>
#include <limits>
#include <sstream>
#include <string>
#include <unordered_map>
#include <vector>

namespace {

struct NaiveScanResult {
    long long scanNs;
    double bestBid;
    double bestAsk;
};

std::string typeToString(OrderType type) {
    return type == OrderType::BUY ? "BUY" : "SELL";
}

bool parseOrderType(const std::string& token, OrderType& typeOut) {
    if (token == "BUY") {
        typeOut = OrderType::BUY;
        return true;
    }
    if (token == "SELL") {
        typeOut = OrderType::SELL;
        return true;
    }
    return false;
}

std::string jsonEscape(const std::string& s) {
    std::string out;
    out.reserve(s.size() + 8);
    for (char c : s) {
        if (c == '\\') {
            out += "\\\\";
        } else if (c == '"') {
            out += "\\\"";
        } else {
            out += c;
        }
    }
    return out;
}

std::string levelsToJson(const std::vector<PriceLevel>& levels) {
    std::ostringstream oss;
    oss << "[";
    for (std::size_t i = 0; i < levels.size(); ++i) {
        const auto& level = levels[i];
        oss << "{";
        oss << "\"price\":" << level.price << ",";
        oss << "\"quantity\":" << level.totalQuantity << ",";
        oss << "\"orders\":" << level.orderCount;
        oss << "}";
        if (i + 1 != levels.size()) {
            oss << ",";
        }
    }
    oss << "]";
    return oss.str();
}

std::string tradesToJson(const std::vector<Trade>& trades) {
    std::ostringstream oss;
    oss << "[";
    for (std::size_t i = 0; i < trades.size(); ++i) {
        const auto& t = trades[i];
        oss << "{";
        oss << "\"buyOrderId\":" << t.buyOrderId << ",";
        oss << "\"sellOrderId\":" << t.sellOrderId << ",";
        oss << "\"price\":" << t.price << ",";
        oss << "\"quantity\":" << t.quantity << ",";
        oss << "\"timestamp\":" << t.timestamp << ",";
        oss << "\"symbol\":\"" << jsonEscape(t.symbol) << "\"";
        oss << "}";
        if (i + 1 != trades.size()) {
            oss << ",";
        }
    }
    oss << "]";
    return oss.str();
}

void removeNaiveOrder(std::vector<Order>& orders, int id) {
    auto it = std::remove_if(orders.begin(), orders.end(), [&](const Order& o) {
        return o.id == id;
    });
    if (it != orders.end()) {
        orders.erase(it, orders.end());
    }
}

void updateNaiveOrderQuantity(std::vector<Order>& orders, int id, int quantity) {
    for (auto& order : orders) {
        if (order.id == id) {
            order.quantity = quantity;
            return;
        }
    }
}

NaiveScanResult benchmarkNaiveScan(const std::vector<Order>& orders) {
    const auto start = std::chrono::high_resolution_clock::now();

    double bestBid = -std::numeric_limits<double>::infinity();
    double bestAsk = std::numeric_limits<double>::infinity();

    for (const auto& order : orders) {
        if (order.quantity <= 0) {
            continue;
        }
        if (order.type == OrderType::BUY) {
            if (order.price > bestBid) {
                bestBid = order.price;
            }
        } else {
            if (order.price < bestAsk) {
                bestAsk = order.price;
            }
        }
    }

    const auto end = std::chrono::high_resolution_clock::now();

    if (!std::isfinite(bestBid)) {
        bestBid = 0.0;
    }
    if (!std::isfinite(bestAsk)) {
        bestAsk = 0.0;
    }

    return NaiveScanResult{
        std::chrono::duration_cast<std::chrono::nanoseconds>(end - start).count(),
        bestBid,
        bestAsk};
}

std::string buildSnapshotJson(const std::string& symbol,
                              OrderBook& book,
                              const std::vector<Order>& naiveOrders,
                              long long matchNs,
                              long long insertNs,
                              long long totalNs,
                              const std::vector<Trade>& trades,
                              const std::string& eventName) {
    const auto bids = book.getTopBids(15);
    const auto asks = book.getTopAsks(15);
    const auto naive = benchmarkNaiveScan(naiveOrders);

    std::ostringstream out;
    out << "{";
    out << "\"event\":\"" << eventName << "\",";
    out << "\"symbol\":\"" << jsonEscape(symbol) << "\",";
    out << "\"orderBook\":{";
    out << "\"bids\":" << levelsToJson(bids) << ",";
    out << "\"asks\":" << levelsToJson(asks);
    out << "},";
    out << "\"trades\":" << tradesToJson(trades) << ",";
    out << "\"tree\":{";
    out << "\"buy\":" << book.getBuyTreeJson(8, 120) << ",";
    out << "\"sell\":" << book.getSellTreeJson(8, 120);
    out << "},";
    out << "\"performance\":{";
    out << "\"matchNs\":" << matchNs << ",";
    out << "\"insertNs\":" << insertNs << ",";
    out << "\"totalNs\":" << totalNs << ",";
    out << "\"naiveScanNs\":" << naive.scanNs << ",";
    out << "\"naiveBestBid\":" << naive.bestBid << ",";
    out << "\"naiveBestAsk\":" << naive.bestAsk;
    out << "}";
    out << "}";
    return out.str();
}

}  // namespace

int main() {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);

    std::unordered_map<std::string, OrderBook> books;
    std::unordered_map<int, Order> activeById;
    std::unordered_map<std::string, std::vector<Order>> naiveOrdersBySymbol;

    std::string line;
    while (std::getline(std::cin, line)) {
        if (line.empty()) {
            continue;
        }

        std::istringstream iss(line);
        std::string cmd;
        iss >> cmd;

        if (cmd == "PLACE") {
            int id = 0;
            std::string typeText;
            double price = 0.0;
            int quantity = 0;
            long long timestamp = 0;
            std::string symbol;

            if (!(iss >> id >> typeText >> price >> quantity >> timestamp >> symbol)) {
                std::cout << "{\"event\":\"error\",\"message\":\"Invalid PLACE command\"}" << '\n';
                std::cout.flush();
                continue;
            }

            if (activeById.find(id) != activeById.end()) {
                std::cout << "{\"event\":\"error\",\"message\":\"Duplicate order id\",\"orderId\":" << id << "}" << '\n';
                std::cout.flush();
                continue;
            }

            OrderType type;
            if (!parseOrderType(typeText, type)) {
                std::cout << "{\"event\":\"error\",\"message\":\"Invalid order type\"}" << '\n';
                std::cout.flush();
                continue;
            }

            Order incoming{id, type, price, quantity, timestamp, symbol};
            OrderBook& book = books[symbol];
            auto& naiveOrders = naiveOrdersBySymbol[symbol];

            const auto opStart = std::chrono::high_resolution_clock::now();
            auto result = book.processOrder(incoming);
            const auto opEnd = std::chrono::high_resolution_clock::now();
            const long long totalNs = std::chrono::duration_cast<std::chrono::nanoseconds>(opEnd - opStart).count();

            for (int removedId : result.removedOrderIds) {
                activeById.erase(removedId);
                removeNaiveOrder(naiveOrders, removedId);
            }

            for (const auto& modified : result.modifiedRestingOrders) {
                auto it = activeById.find(modified.id);
                if (it != activeById.end()) {
                    it->second.quantity = modified.quantity;
                }
                updateNaiveOrderQuantity(naiveOrders, modified.id, modified.quantity);
            }

            if (result.incomingAddedToBook && result.remainingQuantity > 0) {
                incoming.quantity = result.remainingQuantity;
                activeById[incoming.id] = incoming;
                naiveOrders.push_back(incoming);
            }

            std::cout << buildSnapshotJson(symbol,
                                           book,
                                           naiveOrders,
                                           result.matchLatencyNs,
                                           result.insertLatencyNs,
                                           totalNs,
                                           result.trades,
                                           "orderProcessed")
                      << '\n';
            std::cout.flush();
            continue;
        }

        if (cmd == "DELETE") {
            int id = 0;
            std::string symbol;
            if (!(iss >> id >> symbol)) {
                std::cout << "{\"event\":\"error\",\"message\":\"Invalid DELETE command\"}" << '\n';
                std::cout.flush();
                continue;
            }

            auto it = activeById.find(id);
            if (it == activeById.end()) {
                std::cout << "{\"event\":\"orderDeleted\",\"success\":false,\"orderId\":" << id << "}" << '\n';
                std::cout.flush();
                continue;
            }

            if (it->second.symbol != symbol) {
                std::cout << "{\"event\":\"orderDeleted\",\"success\":false,\"message\":\"symbol mismatch\",\"orderId\":" << id << "}" << '\n';
                std::cout.flush();
                continue;
            }

            OrderBook& book = books[symbol];
            Order removed;
            const bool success = book.deleteOrder(id, it->second.type, it->second.price, &removed);
            if (success) {
                removeNaiveOrder(naiveOrdersBySymbol[symbol], id);
                activeById.erase(it);
            }

            std::vector<Trade> noTrades;
            std::cout << buildSnapshotJson(symbol,
                                           book,
                                           naiveOrdersBySymbol[symbol],
                                           0,
                                           0,
                                           0,
                                           noTrades,
                                           "orderDeleted")
                      << '\n';
            std::cout.flush();
            continue;
        }

        if (cmd == "SNAPSHOT") {
            std::string symbol;
            if (!(iss >> symbol)) {
                std::cout << "{\"event\":\"error\",\"message\":\"Invalid SNAPSHOT command\"}" << '\n';
                std::cout.flush();
                continue;
            }
            auto it = books.find(symbol);
            if (it == books.end()) {
                books.try_emplace(symbol);
            }

            std::vector<Trade> noTrades;
            std::cout << buildSnapshotJson(symbol,
                                           books[symbol],
                                           naiveOrdersBySymbol[symbol],
                                           0,
                                           0,
                                           0,
                                           noTrades,
                                           "snapshot")
                      << '\n';
            std::cout.flush();
            continue;
        }

        std::cout << "{\"event\":\"error\",\"message\":\"Unknown command\"}" << '\n';
        std::cout.flush();
    }

    return 0;
}
