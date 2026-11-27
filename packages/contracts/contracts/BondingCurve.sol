// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title BondingCurve
/// @notice Constant-product bonding curve router for all Memepad coins.
contract BondingCurve is ReentrancyGuard {
    struct Pool {
        address coin;
        address creator;
        uint256 virtualEth;
        uint256 virtualCoins;
        uint256 realEth;
        uint256 realCoins;
        bool exists;
    }

    address public factory;
    address public immutable deployer;
    address public feeRecipient;
    uint256 public protocolFeeBps;

    uint256 public constant VIRTUAL_ETH = 30 ether;
    uint256 public constant VIRTUAL_COINS = 1_073_000_000 ether;

    mapping(address => Pool) public pools;

    event CoinBought(
        address indexed coin,
        address indexed buyer,
        uint256 ethAmount,
        uint256 coinAmount
    );

    event CoinSold(
        address indexed coin,
        address indexed seller,
        uint256 ethAmount,
        uint256 coinAmount
    );

    event PoolCreated(address indexed coin, address indexed creator);
    event FeeRecipientUpdated(address indexed recipient);
    event ProtocolFeeUpdated(uint256 feeBps);

    modifier onlyFactory() {
        require(msg.sender == factory, "Only factory");
        _;
    }

    constructor(address feeRecipient_, uint256 protocolFeeBps_) {
        require(feeRecipient_ != address(0), "Invalid fee recipient");
        require(protocolFeeBps_ <= 1_000, "Fee too high");

        deployer = msg.sender;
        feeRecipient = feeRecipient_;
        protocolFeeBps = protocolFeeBps_;
    }

    function setFactory(address factory_) external {
        require(msg.sender == deployer, "Only deployer");
        require(factory == address(0), "Factory set");
        require(factory_ != address(0), "Invalid factory");
        factory = factory_;
    }

    function createPool(address coin, address creator) external onlyFactory {
        require(coin != address(0), "Invalid coin");
        require(!pools[coin].exists, "Pool exists");

        pools[coin] = Pool({
            coin: coin,
            creator: creator,
            virtualEth: VIRTUAL_ETH,
            virtualCoins: VIRTUAL_COINS,
            realEth: 0,
            realCoins: IERC20(coin).balanceOf(address(this)),
            exists: true
        });

        emit PoolCreated(coin, creator);
    }

    function buy(address coin) external payable nonReentrant {
        require(msg.value > 0, "No ETH sent");
        Pool storage pool = pools[coin];
        require(pool.exists, "Pool not found");

        uint256 fee = (msg.value * protocolFeeBps) / 10_000;
        uint256 ethIn = msg.value - fee;

        uint256 coinsOut = _getCoinsForEth(pool, ethIn);
        require(coinsOut > 0 && coinsOut <= pool.realCoins, "Insufficient liquidity");

        pool.realEth += ethIn;
        pool.realCoins -= coinsOut;

        _sendFee(fee);
        IERC20(coin).transfer(msg.sender, coinsOut);

        emit CoinBought(coin, msg.sender, msg.value, coinsOut);
    }

    function sell(address coin, uint256 coinAmount) external nonReentrant {
        require(coinAmount > 0, "No coins sent");
        Pool storage pool = pools[coin];
        require(pool.exists, "Pool not found");

        IERC20(coin).transferFrom(msg.sender, address(this), coinAmount);

        uint256 ethOutGross = _getEthForCoins(pool, coinAmount);
        if (ethOutGross > pool.realEth) ethOutGross = pool.realEth;
        require(ethOutGross > 0, "Insufficient liquidity");

        uint256 fee = (ethOutGross * protocolFeeBps) / 10_000;
        uint256 ethOut = ethOutGross - fee;

        pool.realEth -= ethOutGross;
        pool.realCoins += coinAmount;

        _sendFee(fee);
        (bool sent, ) = payable(msg.sender).call{value: ethOut}("");
        require(sent, "ETH transfer failed");

        emit CoinSold(coin, msg.sender, ethOut, coinAmount);
    }

    function getBuyQuote(address coin, uint256 ethIn) external view returns (uint256 coinsOut, uint256 fee) {
        Pool storage pool = pools[coin];
        require(pool.exists, "Pool not found");
        fee = (ethIn * protocolFeeBps) / 10_000;
        coinsOut = _getCoinsForEth(pool, ethIn - fee);
    }

    function getSellQuote(address coin, uint256 coinsIn) external view returns (uint256 ethOut, uint256 fee) {
        Pool storage pool = pools[coin];
        require(pool.exists, "Pool not found");
        uint256 ethGross = _getEthForCoins(pool, coinsIn);
        if (ethGross > pool.realEth) ethGross = pool.realEth;
        fee = (ethGross * protocolFeeBps) / 10_000;
        ethOut = ethGross - fee;
    }

    function setFeeRecipient(address recipient) external {
        require(msg.sender == factory, "Only factory");
        require(recipient != address(0), "Invalid recipient");
        feeRecipient = recipient;
        emit FeeRecipientUpdated(recipient);
    }

    function setProtocolFeeBps(uint256 feeBps) external {
        require(msg.sender == factory, "Only factory");
        require(feeBps <= 1_000, "Fee too high");
        protocolFeeBps = feeBps;
        emit ProtocolFeeUpdated(feeBps);
    }

    function _getCoinsForEth(Pool storage pool, uint256 ethIn) private view returns (uint256) {
        if (ethIn == 0) return 0;

        uint256 ethRes = pool.virtualEth + pool.realEth;
        uint256 coinRes = pool.virtualCoins + pool.realCoins;
        uint256 k = ethRes * coinRes;
        uint256 newEthRes = ethRes + ethIn;
        uint256 newCoinRes = k / newEthRes;

        return coinRes - newCoinRes;
    }

    function _getEthForCoins(Pool storage pool, uint256 coinsIn) private view returns (uint256) {
        if (coinsIn == 0) return 0;

        uint256 ethRes = pool.virtualEth + pool.realEth;
        uint256 coinRes = pool.virtualCoins + pool.realCoins;
        uint256 k = ethRes * coinRes;
        uint256 newCoinRes = coinRes + coinsIn;
        uint256 newEthRes = k / newCoinRes;

        return ethRes - newEthRes;
    }

    function _sendFee(uint256 fee) private {
        if (fee == 0) return;
        (bool sent, ) = payable(feeRecipient).call{value: fee}("");
        require(sent, "Fee transfer failed");
    }
}
