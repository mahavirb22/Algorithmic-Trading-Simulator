#include "rb_tree.h"

#include <algorithm>
#include <chrono>
#include <cmath>
#include <sstream>

namespace {
constexpr double EPS = 1e-9;
}

RBTree::Node::Node()
    : key(0.0), color(Color::BLACK), left(nullptr), right(nullptr), parent(nullptr) {}

RBTree::Node::Node(double k)
    : key(k), color(Color::RED), left(nullptr), right(nullptr), parent(nullptr) {}

RBTree::RBTree(bool ascending)
    : root_(nullptr), nil_(new Node()), ascending_(ascending), nodeCount_(0) {
    nil_->color = Color::BLACK;
    nil_->left = nil_;
    nil_->right = nil_;
    nil_->parent = nil_;
    root_ = nil_;
}

RBTree::~RBTree() {
    clear(root_);
    delete nil_;
}

bool RBTree::isEqual(double a, double b) {
    return std::fabs(a - b) < EPS;
}

bool RBTree::less(double a, double b) const {
    if (ascending_) {
        return a < b;
    }
    return a > b;
}

RBTree::Node* RBTree::findNode(double key) const {
    Node* curr = root_;
    while (curr != nil_) {
        if (isEqual(curr->key, key)) {
            return curr;
        }
        if (less(key, curr->key)) {
            curr = curr->left;
        } else {
            curr = curr->right;
        }
    }
    return nil_;
}

RBTree::Node* RBTree::minimum(Node* node) const {
    while (node != nil_ && node->left != nil_) {
        node = node->left;
    }
    return node;
}

RBTree::Node* RBTree::maximum(Node* node) const {
    while (node != nil_ && node->right != nil_) {
        node = node->right;
    }
    return node;
}

void RBTree::leftRotate(Node* x) {
    Node* y = x->right;
    x->right = y->left;
    if (y->left != nil_) {
        y->left->parent = x;
    }
    y->parent = x->parent;
    if (x->parent == nil_) {
        root_ = y;
    } else if (x == x->parent->left) {
        x->parent->left = y;
    } else {
        x->parent->right = y;
    }
    y->left = x;
    x->parent = y;
}

void RBTree::rightRotate(Node* y) {
    Node* x = y->left;
    y->left = x->right;
    if (x->right != nil_) {
        x->right->parent = y;
    }
    x->parent = y->parent;
    if (y->parent == nil_) {
        root_ = x;
    } else if (y == y->parent->right) {
        y->parent->right = x;
    } else {
        y->parent->left = x;
    }
    x->right = y;
    y->parent = x;
}

void RBTree::insertFixup(Node* z) {
    while (z->parent->color == Color::RED) {
        if (z->parent == z->parent->parent->left) {
            Node* y = z->parent->parent->right;
            if (y->color == Color::RED) {
                z->parent->color = Color::BLACK;
                y->color = Color::BLACK;
                z->parent->parent->color = Color::RED;
                z = z->parent->parent;
            } else {
                if (z == z->parent->right) {
                    z = z->parent;
                    leftRotate(z);
                }
                z->parent->color = Color::BLACK;
                z->parent->parent->color = Color::RED;
                rightRotate(z->parent->parent);
            }
        } else {
            Node* y = z->parent->parent->left;
            if (y->color == Color::RED) {
                z->parent->color = Color::BLACK;
                y->color = Color::BLACK;
                z->parent->parent->color = Color::RED;
                z = z->parent->parent;
            } else {
                if (z == z->parent->left) {
                    z = z->parent;
                    rightRotate(z);
                }
                z->parent->color = Color::BLACK;
                z->parent->parent->color = Color::RED;
                leftRotate(z->parent->parent);
            }
        }
    }
    root_->color = Color::BLACK;
}

void RBTree::insertOrder(const Order& order) {
    Node* existing = findNode(order.price);
    if (existing != nil_) {
        existing->orders.push_back(order);
        return;
    }

    Node* z = new Node(order.price);
    z->orders.push_back(order);
    z->left = nil_;
    z->right = nil_;
    z->parent = nil_;

    Node* y = nil_;
    Node* x = root_;

    while (x != nil_) {
        y = x;
        if (less(z->key, x->key)) {
            x = x->left;
        } else {
            x = x->right;
        }
    }

    z->parent = y;
    if (y == nil_) {
        root_ = z;
    } else if (less(z->key, y->key)) {
        y->left = z;
    } else {
        y->right = z;
    }

    nodeCount_++;
    insertFixup(z);
}

void RBTree::transplant(Node* u, Node* v) {
    if (u->parent == nil_) {
        root_ = v;
    } else if (u == u->parent->left) {
        u->parent->left = v;
    } else {
        u->parent->right = v;
    }
    v->parent = u->parent;
}

void RBTree::deleteFixup(Node* x) {
    while (x != root_ && x->color == Color::BLACK) {
        if (x == x->parent->left) {
            Node* w = x->parent->right;
            if (w->color == Color::RED) {
                w->color = Color::BLACK;
                x->parent->color = Color::RED;
                leftRotate(x->parent);
                w = x->parent->right;
            }
            if (w->left->color == Color::BLACK && w->right->color == Color::BLACK) {
                w->color = Color::RED;
                x = x->parent;
            } else {
                if (w->right->color == Color::BLACK) {
                    w->left->color = Color::BLACK;
                    w->color = Color::RED;
                    rightRotate(w);
                    w = x->parent->right;
                }
                w->color = x->parent->color;
                x->parent->color = Color::BLACK;
                w->right->color = Color::BLACK;
                leftRotate(x->parent);
                x = root_;
            }
        } else {
            Node* w = x->parent->left;
            if (w->color == Color::RED) {
                w->color = Color::BLACK;
                x->parent->color = Color::RED;
                rightRotate(x->parent);
                w = x->parent->left;
            }
            if (w->right->color == Color::BLACK && w->left->color == Color::BLACK) {
                w->color = Color::RED;
                x = x->parent;
            } else {
                if (w->left->color == Color::BLACK) {
                    w->right->color = Color::BLACK;
                    w->color = Color::RED;
                    leftRotate(w);
                    w = x->parent->left;
                }
                w->color = x->parent->color;
                x->parent->color = Color::BLACK;
                w->left->color = Color::BLACK;
                rightRotate(x->parent);
                x = root_;
            }
        }
    }
    x->color = Color::BLACK;
}

void RBTree::deleteNode(Node* z) {
    Node* y = z;
    Color yOriginalColor = y->color;
    Node* x = nullptr;

    if (z->left == nil_) {
        x = z->right;
        transplant(z, z->right);
    } else if (z->right == nil_) {
        x = z->left;
        transplant(z, z->left);
    } else {
        y = minimum(z->right);
        yOriginalColor = y->color;
        x = y->right;
        if (y->parent == z) {
            x->parent = y;
        } else {
            transplant(y, y->right);
            y->right = z->right;
            y->right->parent = y;
        }
        transplant(z, y);
        y->left = z->left;
        y->left->parent = y;
        y->color = z->color;
    }

    delete z;
    nodeCount_--;

    if (yOriginalColor == Color::BLACK) {
        deleteFixup(x);
    }
}

bool RBTree::deleteOrderByIdAtPrice(int orderId, double price, Order* removedOrder) {
    Node* node = findNode(price);
    if (node == nil_) {
        return false;
    }

    auto it = std::find_if(node->orders.begin(), node->orders.end(), [&](const Order& o) {
        return o.id == orderId;
    });

    if (it == node->orders.end()) {
        return false;
    }

    if (removedOrder) {
        *removedOrder = *it;
    }

    node->orders.erase(it);

    if (node->orders.empty()) {
        deleteNode(node);
    }
    return true;
}

bool RBTree::deletePriceLevel(double price) {
    Node* node = findNode(price);
    if (node == nil_) {
        return false;
    }
    deleteNode(node);
    return true;
}

bool RBTree::hasBest() const {
    return root_ != nil_;
}

double RBTree::bestPrice() const {
    Node* node = minimum(root_);
    if (node == nil_) {
        return 0.0;
    }
    return node->key;
}

std::vector<Order>* RBTree::bestOrders() {
    Node* node = minimum(root_);
    if (node == nil_) {
        return nullptr;
    }
    return &node->orders;
}

const std::vector<Order>* RBTree::bestOrders() const {
    Node* node = minimum(root_);
    if (node == nil_) {
        return nullptr;
    }
    return &node->orders;
}

int RBTree::totalQuantity(const std::vector<Order>& orders) const {
    int total = 0;
    for (const auto& order : orders) {
        total += order.quantity;
    }
    return total;
}

void RBTree::collectTopLevels(Node* node, std::vector<PriceLevel>& levels, int maxLevels) const {
    if (node == nil_ || static_cast<int>(levels.size()) >= maxLevels) {
        return;
    }

    collectTopLevels(node->left, levels, maxLevels);
    if (static_cast<int>(levels.size()) >= maxLevels) {
        return;
    }

    levels.push_back(PriceLevel{node->key, totalQuantity(node->orders), static_cast<int>(node->orders.size())});

    if (static_cast<int>(levels.size()) >= maxLevels) {
        return;
    }
    collectTopLevels(node->right, levels, maxLevels);
}

std::vector<PriceLevel> RBTree::getTopLevels(int maxLevels) const {
    std::vector<PriceLevel> levels;
    levels.reserve(maxLevels > 0 ? maxLevels : 0);
    collectTopLevels(root_, levels, maxLevels);
    return levels;
}

std::string RBTree::nodeToJson(Node* node, int depth, int maxDepth, int& visited, int maxNodes) const {
    if (node == nil_) {
        return "null";
    }
    if (depth > maxDepth || visited >= maxNodes) {
        return "null";
    }
    visited++;

    std::ostringstream oss;
    oss << "{"
        << "\"name\":\"" << node->key << " (" << totalQuantity(node->orders) << ")\",";
    oss << "\"attributes\":{";
    oss << "\"price\":" << node->key << ",";
    oss << "\"orders\":" << node->orders.size() << ",";
    oss << "\"totalQty\":" << totalQuantity(node->orders) << ",";
    oss << "\"color\":\"" << (node->color == Color::RED ? "RED" : "BLACK") << "\"";
    oss << "},";

    oss << "\"nodeColor\":\"" << (node->color == Color::RED ? "#ef4444" : "#111827") << "\",";
    oss << "\"children\":[";
    oss << nodeToJson(node->left, depth + 1, maxDepth, visited, maxNodes) << ",";
    oss << nodeToJson(node->right, depth + 1, maxDepth, visited, maxNodes);
    oss << "]}";

    return oss.str();
}

std::string RBTree::getTreeStructureJson(int maxDepth, int maxNodes) const {
    if (root_ == nil_) {
        return "null";
    }
    int visited = 0;
    return nodeToJson(root_, 1, maxDepth, visited, maxNodes);
}

void RBTree::clear(Node* node) {
    if (node == nil_) {
        return;
    }
    clear(node->left);
    clear(node->right);
    delete node;
}

OrderBook::OrderBook() : buyTree_(false), sellTree_(true) {}

void OrderBook::matchBuyOrder(Order& incoming, MatchResult& result) {
    while (incoming.quantity > 0 && sellTree_.hasBest() && sellTree_.bestPrice() <= incoming.price + EPS) {
        const double levelPrice = sellTree_.bestPrice();
        std::vector<Order>* restingOrders = sellTree_.bestOrders();
        if (!restingOrders || restingOrders->empty()) {
            break;
        }

        std::size_t idx = 0;
        while (idx < restingOrders->size() && incoming.quantity > 0) {
            Order& resting = (*restingOrders)[idx];
            const int qty = std::min(incoming.quantity, resting.quantity);

            result.trades.push_back(Trade{incoming.id, resting.id, levelPrice, qty, incoming.timestamp, incoming.symbol});

            incoming.quantity -= qty;
            resting.quantity -= qty;

            if (resting.quantity == 0) {
                result.removedOrderIds.push_back(resting.id);
                restingOrders->erase(restingOrders->begin() + static_cast<long long>(idx));
            } else {
                result.modifiedRestingOrders.push_back(resting);
                idx++;
            }
        }

        if (restingOrders->empty()) {
            sellTree_.deletePriceLevel(levelPrice);
        }
    }
}

void OrderBook::matchSellOrder(Order& incoming, MatchResult& result) {
    while (incoming.quantity > 0 && buyTree_.hasBest() && buyTree_.bestPrice() + EPS >= incoming.price) {
        const double levelPrice = buyTree_.bestPrice();
        std::vector<Order>* restingOrders = buyTree_.bestOrders();
        if (!restingOrders || restingOrders->empty()) {
            break;
        }

        std::size_t idx = 0;
        while (idx < restingOrders->size() && incoming.quantity > 0) {
            Order& resting = (*restingOrders)[idx];
            const int qty = std::min(incoming.quantity, resting.quantity);

            result.trades.push_back(Trade{resting.id, incoming.id, levelPrice, qty, incoming.timestamp, incoming.symbol});

            incoming.quantity -= qty;
            resting.quantity -= qty;

            if (resting.quantity == 0) {
                result.removedOrderIds.push_back(resting.id);
                restingOrders->erase(restingOrders->begin() + static_cast<long long>(idx));
            } else {
                result.modifiedRestingOrders.push_back(resting);
                idx++;
            }
        }

        if (restingOrders->empty()) {
            buyTree_.deletePriceLevel(levelPrice);
        }
    }
}

OrderBook::MatchResult OrderBook::processOrder(Order incoming) {
    MatchResult result;
    result.remainingQuantity = incoming.quantity;
    result.incomingAddedToBook = false;
    result.matchLatencyNs = 0;
    result.insertLatencyNs = 0;

    const auto matchStart = std::chrono::high_resolution_clock::now();

    if (incoming.type == OrderType::BUY) {
        matchBuyOrder(incoming, result);
    } else {
        matchSellOrder(incoming, result);
    }

    const auto matchEnd = std::chrono::high_resolution_clock::now();
    result.matchLatencyNs = std::chrono::duration_cast<std::chrono::nanoseconds>(matchEnd - matchStart).count();

    if (incoming.quantity > 0) {
        const auto insertStart = std::chrono::high_resolution_clock::now();
        if (incoming.type == OrderType::BUY) {
            buyTree_.insertOrder(incoming);
        } else {
            sellTree_.insertOrder(incoming);
        }
        const auto insertEnd = std::chrono::high_resolution_clock::now();
        result.insertLatencyNs = std::chrono::duration_cast<std::chrono::nanoseconds>(insertEnd - insertStart).count();
        result.incomingAddedToBook = true;
    }

    result.remainingQuantity = incoming.quantity;
    return result;
}

bool OrderBook::deleteOrder(int orderId, OrderType type, double price, Order* removedOrder) {
    if (type == OrderType::BUY) {
        return buyTree_.deleteOrderByIdAtPrice(orderId, price, removedOrder);
    }
    return sellTree_.deleteOrderByIdAtPrice(orderId, price, removedOrder);
}

std::vector<PriceLevel> OrderBook::getTopBids(int maxLevels) const {
    return buyTree_.getTopLevels(maxLevels);
}

std::vector<PriceLevel> OrderBook::getTopAsks(int maxLevels) const {
    return sellTree_.getTopLevels(maxLevels);
}

std::string OrderBook::getBuyTreeJson(int maxDepth, int maxNodes) const {
    return buyTree_.getTreeStructureJson(maxDepth, maxNodes);
}

std::string OrderBook::getSellTreeJson(int maxDepth, int maxNodes) const {
    return sellTree_.getTreeStructureJson(maxDepth, maxNodes);
}
