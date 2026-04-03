#ifndef RB_TREE_H
#define RB_TREE_H

#include <functional>
#include <string>
#include <unordered_map>
#include <vector>

enum class OrderType {
    BUY,
    SELL
};

struct Order {
    int id;
    OrderType type;
    double price;
    int quantity;
    long long timestamp;
    std::string symbol;
};

struct Trade {
    int buyOrderId;
    int sellOrderId;
    double price;
    int quantity;
    long long timestamp;
    std::string symbol;
};

struct PriceLevel {
    double price;
    int totalQuantity;
    int orderCount;
};

class RBTree {
public:
    explicit RBTree(bool ascending = true);
    ~RBTree();

    RBTree(const RBTree&) = delete;
    RBTree& operator=(const RBTree&) = delete;

    void insertOrder(const Order& order);
    bool deleteOrderByIdAtPrice(int orderId, double price, Order* removedOrder = nullptr);
    bool deletePriceLevel(double price);

    bool hasBest() const;
    double bestPrice() const;
    std::vector<Order>* bestOrders();
    const std::vector<Order>* bestOrders() const;

    std::vector<PriceLevel> getTopLevels(int maxLevels) const;
    std::string getTreeStructureJson(int maxDepth, int maxNodes) const;

private:
    enum class Color {
        RED,
        BLACK
    };

    struct Node {
        double key;
        std::vector<Order> orders;
        Color color;
        Node* left;
        Node* right;
        Node* parent;

        Node();
        explicit Node(double k);
    };

    Node* root_;
    Node* nil_;
    bool ascending_;
    int nodeCount_;

    static bool isEqual(double a, double b);
    bool less(double a, double b) const;

    Node* findNode(double key) const;
    Node* minimum(Node* node) const;
    Node* maximum(Node* node) const;

    void leftRotate(Node* x);
    void rightRotate(Node* y);
    void insertFixup(Node* z);
    void transplant(Node* u, Node* v);
    void deleteFixup(Node* x);
    void deleteNode(Node* z);

    void clear(Node* node);

    int totalQuantity(const std::vector<Order>& orders) const;
    void collectTopLevels(Node* node, std::vector<PriceLevel>& levels, int maxLevels) const;
    std::string nodeToJson(Node* node, int depth, int maxDepth, int& visited, int maxNodes) const;
};

class OrderBook {
public:
    OrderBook();

    struct MatchResult {
        std::vector<Trade> trades;
        std::vector<int> removedOrderIds;
        std::vector<Order> modifiedRestingOrders;
        int remainingQuantity;
        bool incomingAddedToBook;
        long long matchLatencyNs;
        long long insertLatencyNs;
    };

    MatchResult processOrder(Order incoming);
    bool deleteOrder(int orderId, OrderType type, double price, Order* removedOrder = nullptr);

    std::vector<PriceLevel> getTopBids(int maxLevels) const;
    std::vector<PriceLevel> getTopAsks(int maxLevels) const;

    std::string getBuyTreeJson(int maxDepth, int maxNodes) const;
    std::string getSellTreeJson(int maxDepth, int maxNodes) const;

private:
    RBTree buyTree_;
    RBTree sellTree_;

    void matchBuyOrder(Order& incoming, MatchResult& result);
    void matchSellOrder(Order& incoming, MatchResult& result);
};

#endif
